export default class RequestError extends Error {
  constructor(obj) {
    super(obj.message);
    this.code = obj.code;
    this.internalCode = obj.internalCode;
    this.ignoreSentry = obj.ignoreSentry;
  }
}
