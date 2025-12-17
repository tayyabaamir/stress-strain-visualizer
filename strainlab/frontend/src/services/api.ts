import axios, { AxiosInstance, AxiosError } from 'axios';
import {
    UploadResponse,
    ColumnMapping,
    CleaningOptions,
    CleanResponse,
    InterpolateRequest,
    InterpolateResponse,
    CompareResponse,
    PropertiesResponse,
    LinearRegion,
    InterpolationMethod,
    MechanicalProperties,
} from '../types';

// Create axios instance
const api: AxiosInstance = axios.create({
    baseURL: '/api',
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Error handler
const handleError = (error: AxiosError): never => {
    if (error.response) {
        const detail = (error.response.data as { detail?: string })?.detail || 'An error occurred';
        throw new Error(detail);
    } else if (error.request) {
        throw new Error('Network error: Unable to reach the server');
    } else {
        throw new Error(error.message || 'An unexpected error occurred');
    }
};

// Upload API
export const uploadFile = async (file: File): Promise<UploadResponse> => {
    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await api.post<UploadResponse>('/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    } catch (error) {
        throw handleError(error as AxiosError);
    }
};

export const uploadManualData = async (
    strain: number[],
    stress: number[],
    name: string = 'manual_input'
): Promise<UploadResponse> => {
    try {
        const response = await api.post<UploadResponse>('/upload/manual', {
            strain,
            stress,
            name,
        });
        return response.data;
    } catch (error) {
        throw handleError(error as AxiosError);
    }
};

export const getDatasetPreview = async (
    datasetId: string,
    rows: number = 20
): Promise<{ data: Record<string, unknown>[]; total_rows: number }> => {
    try {
        const response = await api.get(`/upload/${datasetId}/preview`, {
            params: { rows },
        });
        return response.data;
    } catch (error) {
        throw handleError(error as AxiosError);
    }
};

export const deleteDataset = async (datasetId: string): Promise<void> => {
    try {
        await api.delete(`/upload/${datasetId}`);
    } catch (error) {
        throw handleError(error as AxiosError);
    }
};

// Clean API
export const cleanData = async (
    datasetId: string,
    columnMapping: ColumnMapping,
    cleaningOptions: CleaningOptions
): Promise<CleanResponse> => {
    try {
        const response = await api.post<CleanResponse>('/clean', {
            dataset_id: datasetId,
            column_mapping: columnMapping,
            cleaning_options: cleaningOptions,
        });
        return response.data;
    } catch (error) {
        throw handleError(error as AxiosError);
    }
};

export const getCleanedData = async (
    datasetId: string
): Promise<{ strain: number[]; stress: number[] }> => {
    try {
        const response = await api.get(`/clean/${datasetId}/data`);
        return response.data;
    } catch (error) {
        throw handleError(error as AxiosError);
    }
};

// Interpolation API
export const interpolateData = async (
    request: InterpolateRequest
): Promise<InterpolateResponse> => {
    try {
        const response = await api.post<InterpolateResponse>('/interpolate', request);
        return response.data;
    } catch (error) {
        throw handleError(error as AxiosError);
    }
};

export const compareMethods = async (
    datasetId: string,
    methods: InterpolationMethod[],
    resolution: number = 500
): Promise<CompareResponse> => {
    try {
        const response = await api.post<CompareResponse>('/interpolate/compare', {
            dataset_id: datasetId,
            methods,
            resolution,
        });
        return response.data;
    } catch (error) {
        throw handleError(error as AxiosError);
    }
};

// Classical Interpolation API
export interface DifferenceTableResponse {
    dataset_id: string;
    forward_table: (number | null)[][];
    backward_table: (number | null)[][];
    central_table: (number | null)[][];
    spacing_h: number;
    strain_values: number[];
    stress_values: number[];
    warnings: string[];
}

export interface ClassicalCompareResponse {
    dataset_id: string;
    strain_values: number[];
    results: Record<string, number[] | null>;
    original_strain: number[];
    original_stress: number[];
    metadata: Record<string, unknown>;
    warnings: Record<string, string[]>;
}

export const getDifferenceTables = async (
    datasetId: string,
    numPoints: number = 11
): Promise<DifferenceTableResponse> => {
    try {
        const response = await api.get<DifferenceTableResponse>(
            `/interpolate/difference-table/${datasetId}`,
            { params: { num_points: numPoints } }
        );
        return response.data;
    } catch (error) {
        throw handleError(error as AxiosError);
    }
};

export const compareClassicalMethods = async (
    datasetId: string,
    resolution: number = 500,
    numBasePoints: number = 11
): Promise<ClassicalCompareResponse> => {
    try {
        const response = await api.get<ClassicalCompareResponse>(
            `/interpolate/classical-compare/${datasetId}`,
            { params: { resolution, num_base_points: numBasePoints } }
        );
        return response.data;
    } catch (error) {
        throw handleError(error as AxiosError);
    }
};

export const predictStress = async (
    datasetId: string,
    strainValue: number,
    method: InterpolationMethod
): Promise<{ strain: number; predicted_stress: number; is_extrapolated: boolean }> => {
    try {
        const response = await api.post('/interpolate/predict', {
            dataset_id: datasetId,
            strain_value: strainValue,
            method,
        });
        return response.data;
    } catch (error) {
        throw handleError(error as AxiosError);
    }
};

// Properties API
export const extractProperties = async (
    datasetId: string,
    linearRegion: LinearRegion,
    calculateToughness: boolean = true,
    interpolationMethod: InterpolationMethod = 'cubic_spline'
): Promise<PropertiesResponse> => {
    try {
        const response = await api.post<PropertiesResponse>('/properties', {
            dataset_id: datasetId,
            linear_region: linearRegion,
            calculate_toughness: calculateToughness,
            interpolation_method: interpolationMethod,
        });
        return response.data;
    } catch (error) {
        throw handleError(error as AxiosError);
    }
};

export const autoDetectLinearRegion = async (
    datasetId: string
): Promise<{ strain_start: number; strain_end: number; youngs_modulus: number; r_squared: number }> => {
    try {
        const response = await api.post(`/properties/auto-detect-linear`, null, {
            params: { dataset_id: datasetId },
        });
        return response.data;
    } catch (error) {
        throw handleError(error as AxiosError);
    }
};

// Report/Export API
export const generateReport = async (
    datasetId: string,
    filename: string,
    columnMapping: ColumnMapping,
    cleaningOptions: CleaningOptions,
    interpolationMethod: InterpolationMethod,
    interpolationParams: Record<string, unknown>,
    properties: MechanicalProperties
): Promise<Blob> => {
    try {
        const response = await api.post(
            '/report',
            {
                dataset_id: datasetId,
                filename,
                column_mapping: columnMapping,
                cleaning_options: cleaningOptions,
                interpolation_method: interpolationMethod,
                interpolation_params: interpolationParams,
                properties,
            },
            {
                responseType: 'blob',
            }
        );
        return response.data;
    } catch (error) {
        throw handleError(error as AxiosError);
    }
};

export const exportCSV = async (
    datasetId: string,
    includeOriginal: boolean = true,
    includeInterpolated: boolean = true
): Promise<Blob> => {
    try {
        const response = await api.post(
            '/report/export-csv',
            {
                dataset_id: datasetId,
                include_original: includeOriginal,
                include_interpolated: includeInterpolated,
            },
            {
                responseType: 'blob',
            }
        );
        return response.data;
    } catch (error) {
        throw handleError(error as AxiosError);
    }
};

export const exportInterpolatedCSV = async (
    datasetId: string,
    strainValues: number[],
    stressValues: number[]
): Promise<Blob> => {
    try {
        const response = await api.post(
            '/report/export-interpolated',
            null,
            {
                params: {
                    dataset_id: datasetId,
                },
                data: {
                    strain_values: strainValues,
                    stress_values: stressValues,
                },
                responseType: 'blob',
            }
        );
        return response.data;
    } catch (error) {
        throw handleError(error as AxiosError);
    }
};

// Health check
export const healthCheck = async (): Promise<{ status: string }> => {
    try {
        const response = await api.get('/health');
        return response.data;
    } catch (error) {
        throw handleError(error as AxiosError);
    }
};

export default api;
