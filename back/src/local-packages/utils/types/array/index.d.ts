export function arrayOfIndexes(length: number): number[];
export function concat(x: any[], y: any[]): any[];
export function stringArrayToObject(namesArray: string[]): any[];
export function isArray(object: any): boolean;
export function lastItemArray(array: any[]): any;
export function isLastItemArray(array: any[], index: number): boolean;
export function findAndUpdate(
  condition: Function,
  update: Function,
  array: any[]
): any[];
export function mapObjectValuesToArray(obj: any): any[];
export function sum(array: number[]): number;
export function sumBy(array: any[], func: Function): number;
export function sortArrayByOrder(
  array: any[],
  order: string,
  key: string
): any[];
export function removeDuplicates(array: any[]): any[];
export function splitArray(array: any[], splitFunction: Function): any[];
export function containsAll(arr1: any[], arr2: any[]): any[];
export function sameMembers(arrays: array[]): boolean;
export function getKeysArray(n: number): any[];
export function arrayWithoutValue(array: any[], value: any): any[];
export function append(array: any[], value: any): any[];
export function isEmpty(arr: any[]): boolean;
