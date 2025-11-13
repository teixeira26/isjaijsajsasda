export namespace ORDER_OPTIONS {
  const ASCENDINGLY: string;
  const DESCENDINGLY: string;
}
export namespace SORT_FUNCS {
  export { isHigher as ascendingly };
  export { isLower as descendingly };
}
declare function isHigher(a: any, b: any): boolean;
declare function isLower(a: any, b: any): boolean;
export {};
