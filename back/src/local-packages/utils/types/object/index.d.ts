export function isObject(value: any): boolean;
export function objectToCamelCase(snakeCaseObject: any): any;
export function objectToSnakeCase(camelCaseObject: any): any;
export function isEmptyObject(object: any): boolean;
export function generatePKObject(list: any[], primaryKey: string): any;
export function findKeyByValue(object: any, value: any): string;
export function deleteUndefined(object: any): any;
export function removeEmptyKeys(object: any): any;
export function objectTrim(values: any): any;
export function deleteNull(values: any): any;
export function assignValueToAllKeys(object: any, value: any): any;
export function merge(objects: any[]): any;
export function convertToDotNotation(
  obj: any,
  newObj?: any,
  prefix?: string
): any;
export function getComposedKeyValue(object: any, keys: any[]): string;
