"""
Tests for Interpolation Service
"""
import pytest
import numpy as np
from scipy.interpolate import CubicSpline

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.services.interpolation import InterpolationService
from app.models.schemas import InterpolationMethod, SplineBoundary


class TestInterpolationService:
    """Test suite for interpolation methods"""
    
    @pytest.fixture
    def sample_data(self):
        """Generate sample stress-strain data"""
        # Simulated tensile test data
        strain = np.array([0.0, 0.001, 0.002, 0.003, 0.004, 0.005, 
                          0.006, 0.008, 0.01, 0.015, 0.02, 0.03, 
                          0.05, 0.08, 0.1, 0.12, 0.15])
        
        # Stress with elastic region and plastic deformation
        E = 200000  # Young's modulus (MPa)
        yield_stress = 350
        
        stress = np.where(
            strain < 0.002,
            E * strain,  # Elastic region
            yield_stress + 50 * np.log1p((strain - 0.002) * 100)  # Plastic
        )
        
        return strain, stress
    
    @pytest.fixture
    def simple_data(self):
        """Simple linear data for testing"""
        strain = np.array([0.0, 0.01, 0.02, 0.03, 0.04, 0.05])
        stress = np.array([0.0, 100.0, 200.0, 300.0, 400.0, 500.0])
        return strain, stress
    
    def test_validate_data_sorts(self):
        """Test that validate_data sorts data by strain"""
        strain = np.array([0.02, 0.01, 0.03, 0.0])
        stress = np.array([200, 100, 300, 0])
        
        sorted_strain, sorted_stress = InterpolationService.validate_data(strain, stress)
        
        assert np.all(np.diff(sorted_strain) > 0)
        assert list(sorted_strain) == [0.0, 0.01, 0.02, 0.03]
        assert list(sorted_stress) == [0, 100, 200, 300]
    
    def test_validate_data_handles_duplicates(self):
        """Test that duplicate strain values are averaged"""
        strain = np.array([0.0, 0.01, 0.01, 0.02])
        stress = np.array([0, 100, 120, 200])
        
        clean_strain, clean_stress = InterpolationService.validate_data(strain, stress)
        
        assert len(clean_strain) == 3
        assert clean_strain[1] == 0.01
        assert clean_stress[1] == 110  # Average of 100 and 120
    
    def test_linear_interpolation(self, simple_data):
        """Test linear interpolation"""
        strain, stress = simple_data
        
        strain_interp, stress_interp, interp = InterpolationService.linear_interpolation(
            strain, stress, resolution=100
        )
        
        assert len(strain_interp) == 100
        assert len(stress_interp) == 100
        
        # Test interpolator at known points
        assert np.isclose(interp(0.0), 0.0)
        assert np.isclose(interp(0.025), 250.0)  # Midpoint
        assert np.isclose(interp(0.05), 500.0)
    
    def test_linear_interpolation_no_extrapolation(self, simple_data):
        """Test that linear interpolation returns NaN outside domain by default"""
        strain, stress = simple_data
        
        _, _, interp = InterpolationService.linear_interpolation(
            strain, stress, allow_extrapolation=False
        )
        
        assert np.isnan(interp(0.1))  # Beyond max strain
        assert np.isnan(interp(-0.01))  # Before min strain
    
    def test_polynomial_interpolation(self, sample_data):
        """Test polynomial interpolation"""
        strain, stress = sample_data
        
        strain_interp, stress_interp, interp, warnings = InterpolationService.polynomial_interpolation(
            strain, stress, degree=3, resolution=200
        )
        
        assert len(strain_interp) == 200
        assert len(stress_interp) == 200
        
        # Check that interpolator works at data points
        assert np.isclose(interp(strain[0]), stress[0], rtol=0.1)
    
    def test_polynomial_runge_warning(self, sample_data):
        """Test that high degree polynomial triggers Runge warning"""
        strain, stress = sample_data
        
        _, _, _, warnings = InterpolationService.polynomial_interpolation(
            strain, stress, degree=10, resolution=100
        )
        
        assert any("Runge" in w for w in warnings)
    
    def test_cubic_spline_interpolation(self, sample_data):
        """Test cubic spline interpolation"""
        strain, stress = sample_data
        
        strain_interp, stress_interp, spline, warnings = InterpolationService.cubic_spline_interpolation(
            strain, stress, resolution=300, boundary=SplineBoundary.NATURAL
        )
        
        assert len(strain_interp) == 300
        assert isinstance(spline, CubicSpline)
        
        # Spline should pass through all original points
        for s, sig in zip(strain, stress):
            assert np.isclose(spline(s), sig, rtol=1e-10)
    
    def test_cubic_spline_clamped(self, sample_data):
        """Test cubic spline with clamped boundary conditions"""
        strain, stress = sample_data
        
        # Estimate slopes from data
        left_slope = (stress[1] - stress[0]) / (strain[1] - strain[0])
        right_slope = (stress[-1] - stress[-2]) / (strain[-1] - strain[-2])
        
        _, _, spline, warnings = InterpolationService.cubic_spline_interpolation(
            strain, stress, 
            boundary=SplineBoundary.CLAMPED,
            clamped_slopes=(left_slope, right_slope)
        )
        
        # Check derivative at endpoints
        assert np.isclose(spline(strain[0], 1), left_slope, rtol=1e-3)
    
    def test_pchip_interpolation(self, sample_data):
        """Test PCHIP interpolation"""
        strain, stress = sample_data
        
        strain_interp, stress_interp, pchip, warnings = InterpolationService.pchip_interpolation(
            strain, stress, resolution=250
        )
        
        assert len(strain_interp) == 250
        
        # PCHIP preserves monotonicity
        # If stress is monotonically increasing, interpolated should be too
        if np.all(np.diff(stress) >= 0):
            assert np.all(np.diff(stress_interp) >= -1e-10)  # Allow tiny numerical errors
    
    def test_interpolate_dispatcher(self, sample_data):
        """Test the main interpolate dispatcher function"""
        strain, stress = sample_data
        
        for method in InterpolationMethod:
            result = InterpolationService.interpolate(
                strain, stress, method=method, resolution=100
            )
            
            assert "strain_interp" in result
            assert "stress_interp" in result
            assert "interpolator" in result
            assert "domain" in result
            assert len(result["strain_interp"]) == 100
    
    def test_predict(self, simple_data):
        """Test single point prediction"""
        strain, stress = simple_data
        
        result = InterpolationService.interpolate(
            strain, stress, 
            method=InterpolationMethod.LINEAR
        )
        
        predicted, is_extrapolated = InterpolationService.predict(
            result["interpolator"],
            0.025,
            result["domain"]
        )
        
        assert np.isclose(predicted, 250.0)
        assert not is_extrapolated
    
    def test_predict_extrapolation_detection(self, simple_data):
        """Test that extrapolation is detected"""
        strain, stress = simple_data
        
        result = InterpolationService.interpolate(
            strain, stress,
            method=InterpolationMethod.LINEAR,
            allow_extrapolation=True
        )
        
        _, is_extrapolated = InterpolationService.predict(
            result["interpolator"],
            0.1,  # Beyond max strain of 0.05
            result["domain"]
        )
        
        assert is_extrapolated
    
    def test_compare_methods(self, sample_data):
        """Test method comparison"""
        strain, stress = sample_data
        
        methods = [
            InterpolationMethod.LINEAR,
            InterpolationMethod.CUBIC_SPLINE,
            InterpolationMethod.PCHIP
        ]
        
        comparison = InterpolationService.compare_methods(
            strain, stress, methods, resolution=50
        )
        
        assert len(comparison["strain_values"]) == 50
        assert "linear" in comparison["results"]
        assert "cubic_spline" in comparison["results"]
        assert "pchip" in comparison["results"]
    
    def test_insufficient_points_error(self):
        """Test that insufficient points raise appropriate errors"""
        strain = np.array([0.0, 0.01])
        stress = np.array([0.0, 100.0])
        
        with pytest.raises(ValueError):
            InterpolationService.cubic_spline_interpolation(strain, stress)
    
    def test_newton_interpolation(self, simple_data):
        """Test Newton divided difference interpolation"""
        strain, stress = simple_data
        
        strain_interp, stress_interp, newton_poly, warnings = InterpolationService.newton_interpolation(
            strain, stress, resolution=100
        )
        
        assert len(strain_interp) == 100
        
        # Newton polynomial should pass through all points
        for s, sig in zip(strain, stress):
            assert np.isclose(newton_poly(s), sig, rtol=1e-6)


class TestEdgeCases:
    """Test edge cases and error handling"""
    
    def test_single_point(self):
        """Test handling of single data point"""
        strain = np.array([0.01])
        stress = np.array([100.0])
        
        with pytest.raises(ValueError):
            InterpolationService.linear_interpolation(strain, stress)
    
    def test_negative_strain(self):
        """Test data with negative strain values"""
        strain = np.array([-0.02, -0.01, 0.0, 0.01, 0.02])
        stress = np.array([-200, -100, 0, 100, 200])
        
        result = InterpolationService.interpolate(
            strain, stress,
            method=InterpolationMethod.LINEAR
        )
        
        assert result["domain"][0] == -0.02
        assert result["domain"][1] == 0.02
    
    def test_large_dataset(self):
        """Test performance with larger dataset"""
        np.random.seed(42)
        strain = np.linspace(0, 0.2, 1000)
        stress = 200000 * strain + np.random.normal(0, 10, 1000)
        
        result = InterpolationService.interpolate(
            strain, stress,
            method=InterpolationMethod.CUBIC_SPLINE,
            resolution=5000
        )
        
        assert len(result["strain_interp"]) == 5000


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
