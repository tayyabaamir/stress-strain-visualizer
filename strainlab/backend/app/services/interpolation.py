"""
Interpolation Service - Implements various interpolation methods for stress-strain curves
"""
from typing import Tuple, List, Dict, Any, Optional, Callable
import numpy as np
from scipy.interpolate import (
    interp1d, 
    CubicSpline, 
    PchipInterpolator,
    lagrange
)
from scipy.special import comb
import warnings

from ..models.schemas import InterpolationMethod, SplineBoundary
from ..config import MAX_POLY_DEGREE, RUNGE_WARNING_DEGREE


class InterpolationService:
    """Service for performing interpolation on stress-strain data"""
    
    @staticmethod
    def validate_data(strain: np.ndarray, stress: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
        """
        Validate and prepare data for interpolation
        Ensures strain is strictly monotonically increasing
        """
        if len(strain) < 2:
            raise ValueError("At least 2 data points required for interpolation")
        
        # Sort by strain
        sort_idx = np.argsort(strain)
        strain = strain[sort_idx]
        stress = stress[sort_idx]
        
        # Check for strict monotonicity
        strain_diff = np.diff(strain)
        if np.any(strain_diff <= 0):
            # Remove duplicate strain values, keeping mean stress
            unique_strain, indices = np.unique(strain, return_inverse=True)
            unique_stress = np.zeros(len(unique_strain))
            counts = np.zeros(len(unique_strain))
            
            for i, idx in enumerate(indices):
                unique_stress[idx] += stress[i]
                counts[idx] += 1
            
            unique_stress /= counts
            strain = unique_strain
            stress = unique_stress
        
        return strain, stress
    
    @classmethod
    def linear_interpolation(
        cls,
        strain: np.ndarray,
        stress: np.ndarray,
        resolution: int = 500,
        allow_extrapolation: bool = False
    ) -> Tuple[np.ndarray, np.ndarray, Callable]:
        """
        Linear interpolation using scipy.interpolate.interp1d
        """
        strain, stress = cls.validate_data(strain, stress)
        
        fill_value = "extrapolate" if allow_extrapolation else np.nan
        bounds_error = not allow_extrapolation
        
        interpolator = interp1d(
            strain, stress, 
            kind='linear',
            fill_value=fill_value,
            bounds_error=bounds_error
        )
        
        strain_interp = np.linspace(strain.min(), strain.max(), resolution)
        stress_interp = interpolator(strain_interp)
        
        return strain_interp, stress_interp, interpolator
    
    @classmethod
    def polynomial_interpolation(
        cls,
        strain: np.ndarray,
        stress: np.ndarray,
        degree: int = 3,
        resolution: int = 500,
        allow_extrapolation: bool = False
    ) -> Tuple[np.ndarray, np.ndarray, Callable, List[str]]:
        """
        Polynomial interpolation using numpy polyfit (least squares)
        For exact interpolation with Newton/Lagrange, use lagrange_interpolation
        
        Returns: strain_interp, stress_interp, interpolator, warnings
        """
        strain, stress = cls.validate_data(strain, stress)
        warnings_list = []
        
        # Limit degree
        max_degree = min(degree, len(strain) - 1, MAX_POLY_DEGREE)
        if max_degree != degree:
            warnings_list.append(f"Polynomial degree reduced from {degree} to {max_degree}")
        
        if max_degree >= RUNGE_WARNING_DEGREE:
            warnings_list.append(
                f"Warning: Polynomial degree {max_degree} may exhibit Runge phenomenon "
                "(oscillations at boundaries). Consider using spline interpolation."
            )
        
        # Fit polynomial
        coeffs = np.polyfit(strain, stress, max_degree)
        poly = np.poly1d(coeffs)
        
        strain_interp = np.linspace(strain.min(), strain.max(), resolution)
        stress_interp = poly(strain_interp)
        
        # Create interpolator function
        def interpolator(x):
            x = np.asarray(x)
            result = poly(x)
            if not allow_extrapolation:
                mask = (x < strain.min()) | (x > strain.max())
                if np.any(mask):
                    result = np.where(mask, np.nan, result)
            return result
        
        return strain_interp, stress_interp, interpolator, warnings_list
    
    @classmethod
    def lagrange_interpolation(
        cls,
        strain: np.ndarray,
        stress: np.ndarray,
        resolution: int = 500
    ) -> Tuple[np.ndarray, np.ndarray, Callable, List[str]]:
        """
        Exact Lagrange polynomial interpolation through all points
        WARNING: Only suitable for small datasets (<15 points)
        """
        strain, stress = cls.validate_data(strain, stress)
        warnings_list = []
        
        if len(strain) > 15:
            warnings_list.append(
                "Lagrange interpolation with >15 points is numerically unstable. "
                "Using polynomial regression instead."
            )
            return cls.polynomial_interpolation(
                strain, stress, 
                degree=min(10, len(strain)-1),
                resolution=resolution
            )
        
        if len(strain) >= RUNGE_WARNING_DEGREE:
            warnings_list.append(
                f"Warning: Lagrange interpolation with {len(strain)} points "
                "may exhibit Runge phenomenon."
            )
        
        # Use scipy's lagrange
        poly = lagrange(strain, stress)
        
        strain_interp = np.linspace(strain.min(), strain.max(), resolution)
        stress_interp = poly(strain_interp)
        
        return strain_interp, stress_interp, poly, warnings_list
    
    @classmethod
    def newton_divided_differences(cls, x: np.ndarray, y: np.ndarray) -> np.ndarray:
        """
        Compute Newton divided difference coefficients
        """
        n = len(x)
        coef = np.copy(y).astype(float)
        
        for j in range(1, n):
            for i in range(n - 1, j - 1, -1):
                coef[i] = (coef[i] - coef[i - 1]) / (x[i] - x[i - j])
        
        return coef
    
    @classmethod
    def newton_interpolation(
        cls,
        strain: np.ndarray,
        stress: np.ndarray,
        resolution: int = 500
    ) -> Tuple[np.ndarray, np.ndarray, Callable, List[str]]:
        """
        Newton divided difference interpolation
        Mathematically equivalent to Lagrange but more efficient
        """
        strain, stress = cls.validate_data(strain, stress)
        warnings_list = []
        
        if len(strain) > 15:
            warnings_list.append(
                "Newton interpolation with >15 points may be numerically unstable."
            )
        
        if len(strain) >= RUNGE_WARNING_DEGREE:
            warnings_list.append(
                f"Warning: Newton interpolation with {len(strain)} points "
                "may exhibit Runge phenomenon."
            )
        
        coef = cls.newton_divided_differences(strain, stress)
        
        def newton_poly(x_eval):
            """Evaluate Newton polynomial at x_eval"""
            x_eval = np.asarray(x_eval)
            n = len(strain)
            result = coef[-1] * np.ones_like(x_eval, dtype=float)
            
            for i in range(n - 2, -1, -1):
                result = result * (x_eval - strain[i]) + coef[i]
            
            return result
        
        strain_interp = np.linspace(strain.min(), strain.max(), resolution)
        stress_interp = newton_poly(strain_interp)
        
        return strain_interp, stress_interp, newton_poly, warnings_list
    
    @classmethod
    def cubic_spline_interpolation(
        cls,
        strain: np.ndarray,
        stress: np.ndarray,
        resolution: int = 500,
        boundary: SplineBoundary = SplineBoundary.NATURAL,
        clamped_slopes: Optional[Tuple[float, float]] = None,
        allow_extrapolation: bool = False
    ) -> Tuple[np.ndarray, np.ndarray, CubicSpline, List[str]]:
        """
        Cubic spline interpolation using scipy.interpolate.CubicSpline
        """
        strain, stress = cls.validate_data(strain, stress)
        warnings_list = []
        
        if len(strain) < 4:
            raise ValueError("At least 4 points required for cubic spline interpolation")
        
        # Set boundary conditions
        bc_type = 'natural'
        if boundary == SplineBoundary.NATURAL:
            bc_type = 'natural'
        elif boundary == SplineBoundary.NOT_A_KNOT:
            bc_type = 'not-a-knot'
        elif boundary == SplineBoundary.CLAMPED:
            if clamped_slopes is not None:
                bc_type = ((1, clamped_slopes[0]), (1, clamped_slopes[1]))
            else:
                # Estimate slopes from data
                left_slope = (stress[1] - stress[0]) / (strain[1] - strain[0])
                right_slope = (stress[-1] - stress[-2]) / (strain[-1] - strain[-2])
                bc_type = ((1, left_slope), (1, right_slope))
                warnings_list.append("Clamped slopes estimated from endpoint data")
        
        # Create spline
        spline = CubicSpline(strain, stress, bc_type=bc_type, extrapolate=allow_extrapolation)
        
        strain_interp = np.linspace(strain.min(), strain.max(), resolution)
        stress_interp = spline(strain_interp)
        
        return strain_interp, stress_interp, spline, warnings_list
    
    @classmethod
    def pchip_interpolation(
        cls,
        strain: np.ndarray,
        stress: np.ndarray,
        resolution: int = 500,
        allow_extrapolation: bool = False
    ) -> Tuple[np.ndarray, np.ndarray, PchipInterpolator, List[str]]:
        """
        PCHIP (Piecewise Cubic Hermite Interpolating Polynomial) interpolation
        Monotonicity-preserving interpolation
        """
        strain, stress = cls.validate_data(strain, stress)
        warnings_list = []
        
        if len(strain) < 2:
            raise ValueError("At least 2 points required for PCHIP interpolation")
        
        pchip = PchipInterpolator(strain, stress, extrapolate=allow_extrapolation)
        
        strain_interp = np.linspace(strain.min(), strain.max(), resolution)
        stress_interp = pchip(strain_interp)
        
        return strain_interp, stress_interp, pchip, warnings_list
    
    @classmethod
    def interpolate(
        cls,
        strain: np.ndarray,
        stress: np.ndarray,
        method: InterpolationMethod,
        resolution: int = 500,
        polynomial_degree: int = 3,
        spline_boundary: SplineBoundary = SplineBoundary.NATURAL,
        clamped_slopes: Optional[Tuple[float, float]] = None,
        allow_extrapolation: bool = False
    ) -> Dict[str, Any]:
        """
        Main interpolation method dispatcher
        
        Returns dict with:
            - strain_interp: interpolated strain values
            - stress_interp: interpolated stress values
            - interpolator: callable for predictions
            - method_params: parameters used
            - warnings: any warnings generated
            - domain: (min_strain, max_strain)
        """
        strain = np.asarray(strain, dtype=float)
        stress = np.asarray(stress, dtype=float)
        
        method_params = {
            "method": method.value,
            "resolution": resolution
        }
        warnings_list = []
        
        if method == InterpolationMethod.LINEAR:
            strain_interp, stress_interp, interpolator = cls.linear_interpolation(
                strain, stress, resolution, allow_extrapolation
            )
            
        elif method == InterpolationMethod.POLYNOMIAL:
            strain_interp, stress_interp, interpolator, warnings_list = cls.polynomial_interpolation(
                strain, stress, polynomial_degree, resolution, allow_extrapolation
            )
            method_params["degree"] = polynomial_degree
            
        elif method == InterpolationMethod.CUBIC_SPLINE:
            strain_interp, stress_interp, interpolator, warnings_list = cls.cubic_spline_interpolation(
                strain, stress, resolution, spline_boundary, clamped_slopes, allow_extrapolation
            )
            method_params["boundary"] = spline_boundary.value
            if clamped_slopes:
                method_params["clamped_slopes"] = clamped_slopes
                
        elif method == InterpolationMethod.PCHIP:
            strain_interp, stress_interp, interpolator, warnings_list = cls.pchip_interpolation(
                strain, stress, resolution, allow_extrapolation
            )
        else:
            raise ValueError(f"Unknown interpolation method: {method}")
        
        return {
            "strain_interp": strain_interp,
            "stress_interp": stress_interp,
            "interpolator": interpolator,
            "method_params": method_params,
            "warnings": warnings_list,
            "domain": (float(strain.min()), float(strain.max()))
        }
    
    @classmethod
    def predict(
        cls,
        interpolator: Callable,
        strain_value: float,
        domain: Tuple[float, float]
    ) -> Tuple[float, bool]:
        """
        Predict stress for a given strain value
        
        Returns: (predicted_stress, is_extrapolated)
        """
        is_extrapolated = strain_value < domain[0] or strain_value > domain[1]
        predicted = float(interpolator(strain_value))
        
        return predicted, is_extrapolated
    
    @classmethod
    def compare_methods(
        cls,
        strain: np.ndarray,
        stress: np.ndarray,
        methods: List[InterpolationMethod],
        resolution: int = 500
    ) -> Dict[str, Any]:
        """
        Compare multiple interpolation methods
        
        Returns dict with results for each method
        """
        strain = np.asarray(strain, dtype=float)
        stress = np.asarray(stress, dtype=float)
        
        # Common strain values for comparison
        strain_interp = np.linspace(strain.min(), strain.max(), resolution)
        
        results = {}
        all_warnings = {}
        
        for method in methods:
            try:
                result = cls.interpolate(
                    strain, stress, method, 
                    resolution=resolution,
                    polynomial_degree=5  # Default for polynomial
                )
                results[method.value] = result["stress_interp"].tolist()
                if result["warnings"]:
                    all_warnings[method.value] = result["warnings"]
            except Exception as e:
                results[method.value] = None
                all_warnings[method.value] = [str(e)]
        
        return {
            "strain_values": strain_interp.tolist(),
            "results": results,
            "warnings": all_warnings
        }
