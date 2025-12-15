"""
Properties Service - Extract mechanical properties from stress-strain curves
"""
from typing import Tuple, List, Dict, Any, Optional
import numpy as np
from scipy.interpolate import CubicSpline, interp1d
from scipy.optimize import brentq
from scipy.stats import linregress

from ..models.schemas import (
    MechanicalProperties,
    LinearRegion,
    InterpolationMethod
)
from ..config import OFFSET_YIELD_STRAIN, DEFAULT_LINEAR_REGION_END
from .interpolation import InterpolationService


class PropertiesService:
    """Service for extracting mechanical properties from stress-strain curves"""
    
    @staticmethod
    def calculate_youngs_modulus(
        strain: np.ndarray,
        stress: np.ndarray,
        start_strain: float = 0.0,
        end_strain: float = 0.01
    ) -> Tuple[float, float, float, float]:
        """
        Calculate Young's modulus using linear regression in the specified region
        
        Returns: (E, R², actual_start, actual_end)
        """
        # Filter to linear region
        mask = (strain >= start_strain) & (strain <= end_strain)
        strain_region = strain[mask]
        stress_region = stress[mask]
        
        if len(strain_region) < 2:
            raise ValueError(
                f"Insufficient data points in linear region [{start_strain}, {end_strain}]. "
                f"Found {len(strain_region)} points, need at least 2."
            )
        
        # Perform linear regression
        slope, intercept, r_value, p_value, std_err = linregress(strain_region, stress_region)
        
        r_squared = r_value ** 2
        
        return float(slope), float(r_squared), float(strain_region.min()), float(strain_region.max())
    
    @staticmethod
    def auto_detect_linear_region(
        strain: np.ndarray,
        stress: np.ndarray,
        window_size: int = 10,
        r2_threshold: float = 0.99
    ) -> Tuple[float, float]:
        """
        Automatically detect the linear elastic region by scanning for best R²
        
        Returns: (start_strain, end_strain)
        """
        if len(strain) < window_size:
            return float(strain.min()), float(strain.max())
        
        best_r2 = 0
        best_start = 0
        best_end = window_size
        
        # Start from near zero and expand
        for end_idx in range(window_size, len(strain)):
            # Try different starting points
            for start_idx in range(0, min(5, end_idx - window_size + 1)):
                strain_region = strain[start_idx:end_idx]
                stress_region = stress[start_idx:end_idx]
                
                slope, intercept, r_value, p_value, std_err = linregress(
                    strain_region, stress_region
                )
                r2 = r_value ** 2
                
                if r2 > best_r2:
                    best_r2 = r2
                    best_start = start_idx
                    best_end = end_idx
                
                # If R² drops below threshold, we've left the linear region
                if r2 < r2_threshold and best_r2 > r2_threshold:
                    return float(strain[best_start]), float(strain[best_end - 1])
        
        return float(strain[best_start]), float(strain[best_end - 1])
    
    @classmethod
    def find_yield_strength(
        cls,
        strain: np.ndarray,
        stress: np.ndarray,
        youngs_modulus: float,
        offset: float = OFFSET_YIELD_STRAIN,
        interpolation_method: InterpolationMethod = InterpolationMethod.CUBIC_SPLINE
    ) -> Tuple[Optional[float], Optional[float]]:
        """
        Find 0.2% offset yield strength
        
        The offset line is: σ = E * (ε - offset)
        Find intersection with stress-strain curve
        
        Returns: (yield_strength, yield_strain) or (None, None) if not found
        """
        # Create interpolator for the curve
        result = InterpolationService.interpolate(
            strain, stress, 
            method=interpolation_method,
            resolution=1000
        )
        interpolator = result["interpolator"]
        
        # Define the function to find root of:
        # f(ε) = σ_curve(ε) - E*(ε - offset)
        def offset_diff(eps):
            sigma_curve = interpolator(eps)
            sigma_offset = youngs_modulus * (eps - offset)
            return sigma_curve - sigma_offset
        
        # The intersection must be after the offset point and before max strain
        # Start searching from offset strain
        search_start = offset
        search_end = strain.max()
        
        # Sample to find sign change
        eps_samples = np.linspace(search_start, search_end, 500)
        diff_samples = np.array([offset_diff(e) for e in eps_samples])
        
        # Find first sign change (from positive to negative or negative to positive)
        # At ε = offset, offset line starts at 0, curve should be positive
        sign_changes = np.where(np.diff(np.sign(diff_samples)))[0]
        
        if len(sign_changes) == 0:
            # No intersection found
            return None, None
        
        # Use first sign change
        idx = sign_changes[0]
        a, b = eps_samples[idx], eps_samples[idx + 1]
        
        try:
            # Refine with Brent's method
            yield_strain = brentq(offset_diff, a, b, xtol=1e-8)
            yield_strength = float(interpolator(yield_strain))
            return yield_strength, float(yield_strain)
        except Exception:
            # Fallback to linear interpolation between bracketing points
            yield_strain = (a + b) / 2
            yield_strength = float(interpolator(yield_strain))
            return yield_strength, float(yield_strain)
    
    @staticmethod
    def find_uts(
        strain: np.ndarray,
        stress: np.ndarray
    ) -> Tuple[float, float]:
        """
        Find Ultimate Tensile Strength (maximum stress)
        
        Returns: (UTS, strain_at_UTS)
        """
        max_idx = np.argmax(stress)
        return float(stress[max_idx]), float(strain[max_idx])
    
    @staticmethod
    def find_fracture_point(
        strain: np.ndarray,
        stress: np.ndarray
    ) -> Tuple[float, float]:
        """
        Find fracture point (maximum strain)
        
        Returns: (fracture_strain, stress_at_fracture)
        """
        max_strain_idx = np.argmax(strain)
        return float(strain[max_strain_idx]), float(stress[max_strain_idx])
    
    @staticmethod
    def calculate_toughness(
        strain: np.ndarray,
        stress: np.ndarray
    ) -> float:
        """
        Calculate toughness as area under the stress-strain curve
        Using trapezoidal integration
        
        Returns: toughness in MJ/m³ (assuming MPa and mm/mm units)
        """
        # Use trapezoidal rule
        toughness = np.trapz(stress, strain)
        return float(toughness)
    
    @classmethod
    def get_offset_line_points(
        cls,
        strain: np.ndarray,
        youngs_modulus: float,
        offset: float = OFFSET_YIELD_STRAIN,
        num_points: int = 100
    ) -> Dict[str, List[float]]:
        """
        Get points for plotting the 0.2% offset line
        
        Returns: {strain: [...], stress: [...]}
        """
        # Line starts at (offset, 0) and has slope E
        strain_max = strain.max()
        
        # Find where offset line intersects max stress level
        max_stress = np.max(strain) * youngs_modulus  # Rough estimate
        
        strain_line = np.linspace(offset, strain_max * 0.8, num_points)
        stress_line = youngs_modulus * (strain_line - offset)
        
        # Clip to positive stress
        mask = stress_line >= 0
        strain_line = strain_line[mask]
        stress_line = stress_line[mask]
        
        return {
            "strain": strain_line.tolist(),
            "stress": stress_line.tolist()
        }
    
    @classmethod
    def get_linear_fit_line(
        cls,
        strain_start: float,
        strain_end: float,
        youngs_modulus: float,
        intercept: float = 0.0,
        extend_factor: float = 1.2,
        num_points: int = 50
    ) -> Dict[str, List[float]]:
        """
        Get points for plotting the linear fit line
        
        Returns: {strain: [...], stress: [...]}
        """
        # Extend slightly beyond the fit region for visualization
        strain_range = strain_end - strain_start
        strain_line = np.linspace(
            strain_start - strain_range * 0.1,
            strain_end + strain_range * 0.1,
            num_points
        )
        strain_line = strain_line[strain_line >= 0]
        stress_line = youngs_modulus * strain_line + intercept
        
        return {
            "strain": strain_line.tolist(),
            "stress": stress_line.tolist()
        }
    
    @classmethod
    def extract_all_properties(
        cls,
        strain: np.ndarray,
        stress: np.ndarray,
        linear_region: LinearRegion,
        calculate_toughness: bool = True,
        interpolation_method: InterpolationMethod = InterpolationMethod.CUBIC_SPLINE,
        stress_unit: str = "MPa"
    ) -> Dict[str, Any]:
        """
        Extract all mechanical properties from the curve
        
        Returns dict with properties and visualization data
        """
        strain = np.asarray(strain, dtype=float)
        stress = np.asarray(stress, dtype=float)
        warnings_list = []
        
        # Determine linear region
        if linear_region.auto_detect:
            start_strain, end_strain = cls.auto_detect_linear_region(strain, stress)
            warnings_list.append(f"Auto-detected linear region: [{start_strain:.4f}, {end_strain:.4f}]")
        else:
            start_strain = linear_region.strain_start
            end_strain = linear_region.strain_end
        
        # Calculate Young's Modulus
        youngs_modulus, r2, actual_start, actual_end = cls.calculate_youngs_modulus(
            strain, stress, start_strain, end_strain
        )
        
        # Find UTS
        uts, uts_strain = cls.find_uts(strain, stress)
        
        # Find fracture point
        fracture_strain, fracture_stress = cls.find_fracture_point(strain, stress)
        
        # Calculate yield strength
        yield_strength, yield_strain = cls.find_yield_strength(
            strain, stress, youngs_modulus, 
            offset=OFFSET_YIELD_STRAIN,
            interpolation_method=interpolation_method
        )
        
        if yield_strength is None:
            warnings_list.append("Could not determine 0.2% offset yield strength")
        
        # Calculate toughness
        toughness = None
        if calculate_toughness:
            toughness = cls.calculate_toughness(strain, stress)
        
        # Create properties object
        properties = MechanicalProperties(
            youngs_modulus=youngs_modulus,
            youngs_modulus_r2=r2,
            youngs_modulus_unit=stress_unit,
            linear_region_start=actual_start,
            linear_region_end=actual_end,
            yield_strength=yield_strength,
            yield_strain=yield_strain,
            ultimate_tensile_strength=uts,
            uts_strain=uts_strain,
            fracture_strain=fracture_strain,
            fracture_stress=fracture_stress,
            toughness=toughness,
            toughness_unit="MJ/m³"
        )
        
        # Generate visualization lines
        offset_line = cls.get_offset_line_points(strain, youngs_modulus)
        linear_fit = cls.get_linear_fit_line(actual_start, actual_end, youngs_modulus)
        
        return {
            "properties": properties,
            "offset_line": offset_line,
            "linear_fit_line": linear_fit,
            "warnings": warnings_list
        }
