import employeeDataCsv from './employeeData.csv?raw';
import type { EmployeeRecord } from '../types/hr';
import { parseCsvText, parseRawRowsToEmployees } from '../utils/fileIO';

const parsedBuiltIn = parseRawRowsToEmployees(parseCsvText(employeeDataCsv));

export const BUILT_IN_DATASET: EmployeeRecord[] = parsedBuiltIn.records;
export const BUILT_IN_DETECTED_COLUMNS: string[] = parsedBuiltIn.detectedColumns;
export const BUILT_IN_DATASET_NAME = 'Employee_Data.csv';
