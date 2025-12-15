"""
Tests for Properties Extraction Service
"""
import pytest
import numpy as np

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.services.properties import PropertiesService
from app.models.schemas import LinearRegion, InterpolationMethod


class TestPropertiesService:
    """Test suite for mechanical properties extraction"""
    
    @pytest.fixture
    def elastic_plastic_data(self):
        """
        Generate realistic elastic-plastic stress-strain data
        """
        # Material properties
        E = 200000  # Young's modulus (MPa) - typical steel
        yield_stress = 350  # MPa
        
        # Elastic region (0 to yield)
        strain_elastic = np.linspace(0, 0.00175, 50)  # Up to yield strain
        stress_elastic = E * strain_elastic
        
        # Plastic region with hardening
        strain_plastic = np.linspace(0.002, 0.15, 100)
        # Ramberg-Osgood type hardening
        stress_plastic = yield_stress + 200 * (strain_plastic - 0.002) ** 0.4
        
        strain = np.concatenate([strain_elastic, strain_plastic])
        stress = np.concatenate([stress_elastic, stress_plastic])
        
        return strain, stress, E, yield_stress
    
    @pytest.fixture
    def linear_data(self):
        """Pure linear elastic data"""
        E = 70000  # Aluminum
        strain = np.linspace(0, 0.01, 100)
        stress = E * strain
        return strain, stress, E
    
    def test_youngs_modulus_calculation(self, linear_data):
        """Test Young's modulus calculation on linear data"""
        strain, stress, expected_E = linear_data
        
        E, r2, start, end = PropertiesService.calculate_youngs_modulus(
            strain, stress, 0, 0.01
        )
        
        assert np.isclose(E, expected_E, rtol=1e-6)
        assert np.isclose(r2, 1.0, atol=1e-10)
    
    def test_youngs_modulus_partial_range(self, elastic_plastic_data):
        """Test Young's modulus in the elastic region only"""
        strain, stress, expected_E, _ = elastic_plastic_data
        
        # Use only elastic region
        E, r2, _, _ = PropertiesService.calculate_youngs_modulus(
            strain, stress, 0, 0.001
        )
        
        assert np.isclose(E, expected_E, rtol=0.01)  # Within 1%
        assert r2 > 0.99  # High R² indicates linear fit
    
    def test_youngs_modulus_insufficient_points(self):
        """Test that insufficient points raises error"""
        strain = np.array([0.0])
        stress = np.array([0.0])
        
        with pytest.raises(ValueError):
            PropertiesService.calculate_youngs_modulus(strain, stress, 0, 0.01)
    
    def test_auto_detect_linear_region(self, elastic_plastic_data):
        """Test automatic detection of linear region"""
        strain, stress, _, _ = elastic_plastic_data
        
        start, end = PropertiesService.auto_detect_linear_region(strain, stress)
        
        # Should detect region near origin
        assert start >= 0
        assert end < 0.005  # Should end before plastic region
        assert end > start
    
    def test_find_uts(self, elastic_plastic_data):
        """Test Ultimate Tensile Strength detection"""
        strain, stress, _, _ = elastic_plastic_data
        
        uts, uts_strain = PropertiesService.find_uts(strain, stress)
        
        # UTS should be at maximum stress point
        max_stress_idx = np.argmax(stress)
        assert np.isclose(uts, stress[max_stress_idx])
        assert np.isclose(uts_strain, strain[max_stress_idx])
    
    def test_find_fracture_point(self, elastic_plastic_data):
        """Test fracture point detection"""
        strain, stress, _, _ = elastic_plastic_data
        
        frac_strain, frac_stress = PropertiesService.find_fracture_point(strain, stress)
        
        # Fracture should be at maximum strain
        assert np.isclose(frac_strain, strain.max())
    
    def test_calculate_toughness(self, elastic_plastic_data):
        """Test toughness calculation"""
        strain, stress, _, _ = elastic_plastic_data
        
        toughness = PropertiesService.calculate_toughness(strain, stress)
        
        # Toughness should be positive
        assert toughness > 0
        
        # Verify with manual trapezoidal rule
        expected = np.trapz(stress, strain)
        assert np.isclose(toughness, expected)
    
    def test_toughness_linear_case(self, linear_data):
        """Test toughness for linear elastic case"""
        strain, stress, E = linear_data
        
        toughness = PropertiesService.calculate_toughness(strain, stress)
        
        # For linear: toughness = 0.5 * stress_max * strain_max
        expected = 0.5 * stress.max() * strain.max()
        assert np.isclose(toughness, expected, rtol=0.01)
    
    def test_find_yield_strength(self, elastic_plastic_data):
        """Test 0.2% offset yield strength detection"""
        strain, stress, E, expected_yield = elastic_plastic_data
        
        yield_strength, yield_strain = PropertiesService.find_yield_strength(
            strain, stress, E, offset=0.002
        )
        
        assert yield_strength is not None
        assert yield_strain is not None
        
        # Yield strength should be near expected value
        assert abs(yield_strength - expected_yield) < 50  # Within 50 MPa
        
        # Yield strain should be greater than offset
        assert yield_strain > 0.002
    
    def test_yield_strength_no_yielding(self, linear_data):
        """Test yield detection when no yielding occurs"""
        strain, stress, E = linear_data
        
        # For purely linear data, yield point might not be found
        # or it would be at the intersection with the offset line
        yield_strength, yield_strain = PropertiesService.find_yield_strength(
            strain, stress, E, offset=0.002
        )
        
        # May or may not find intersection depending on domain
        # Just verify no crash
        assert yield_strength is None or yield_strength > 0
    
    def test_offset_line_points(self, elastic_plastic_data):
        """Test generation of offset line points for visualization"""
        strain, stress, E, _ = elastic_plastic_data
        
        offset_line = PropertiesService.get_offset_line_points(
            strain, E, offset=0.002
        )
        
        assert "strain" in offset_line
        assert "stress" in offset_line
        assert len(offset_line["strain"]) == len(offset_line["stress"])
        
        # First point should be at (0.002, 0)
        assert offset_line["strain"][0] == 0.002
        assert offset_line["stress"][0] == 0.0
    
    def test_linear_fit_line(self, elastic_plastic_data):
        """Test generation of linear fit line for visualization"""
        strain, stress, E, _ = elastic_plastic_data
        
        fit_line = PropertiesService.get_linear_fit_line(
            strain_start=0.0,
            strain_end=0.001,
            youngs_modulus=E
        )
        
        assert "strain" in fit_line
        assert "stress" in fit_line
        
        # Check slope is correct
        s1, s2 = fit_line["strain"][0], fit_line["strain"][-1]
        sig1, sig2 = fit_line["stress"][0], fit_line["stress"][-1]
        slope = (sig2 - sig1) / (s2 - s1)
        assert np.isclose(slope, E, rtol=1e-6)
    
    def test_extract_all_properties(self, elastic_plastic_data):
        """Test complete properties extraction"""
        strain, stress, expected_E, expected_yield = elastic_plastic_data
        
        linear_region = LinearRegion(
            strain_start=0.0,
            strain_end=0.001,
            auto_detect=False
        )
        
        result = PropertiesService.extract_all_properties(
            strain, stress,
            linear_region=linear_region,
            calculate_toughness=True,
            interpolation_method=InterpolationMethod.CUBIC_SPLINE
        )
        
        props = result["properties"]
        
        # Verify all required properties are present
        assert props.youngs_modulus > 0
        assert 0 <= props.youngs_modulus_r2 <= 1
        assert props.ultimate_tensile_strength > 0
        assert props.fracture_strain > 0
        
        # Check Young's modulus is close to expected
        assert np.isclose(props.youngs_modulus, expected_E, rtol=0.05)
        
        # Check UTS is greater than yield
        if props.yield_strength:
            assert props.ultimate_tensile_strength >= props.yield_strength
        
        # Verify visualization data
        assert result["offset_line"] is not None
        assert result["linear_fit_line"] is not None
    
    def test_extract_properties_auto_detect(self, elastic_plastic_data):
        """Test properties extraction with auto-detect linear region"""
        strain, stress, _, _ = elastic_plastic_data
        
        linear_region = LinearRegion(auto_detect=True)
        
        result = PropertiesService.extract_all_properties(
            strain, stress,
            linear_region=linear_region,
            calculate_toughness=True
        )
        
        # Should have detected a linear region
        assert len(result.get("warnings", [])) > 0
        assert "Auto-detected" in result["warnings"][0]
        
        # Properties should still be valid
        assert result["properties"].youngs_modulus > 0


class TestEdgeCases:
    """Test edge cases and error handling"""
    
    def test_small_dataset(self):
        """Test with minimal dataset"""
        strain = np.array([0.0, 0.001, 0.002, 0.003])
        stress = np.array([0, 200, 400, 600])
        
        linear_region = LinearRegion(strain_start=0, strain_end=0.003)
        
        result = PropertiesService.extract_all_properties(
            strain, stress,
            linear_region=linear_region,
            calculate_toughness=True
        )
        
        assert result["properties"].youngs_modulus > 0
    
    def test_noisy_data(self):
        """Test robustness with noisy data"""
        np.random.seed(42)
        
        E = 200000
        strain = np.linspace(0, 0.01, 100)
        stress = E * strain + np.random.normal(0, 50, 100)  # Add noise
        
        computed_E, r2, _, _ = PropertiesService.calculate_youngs_modulus(
            strain, stress, 0, 0.01
        )
        
        # Should still get reasonable estimate despite noise
        assert np.isclose(computed_E, E, rtol=0.1)  # Within 10%
        assert r2 > 0.9  # Still fairly linear


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
