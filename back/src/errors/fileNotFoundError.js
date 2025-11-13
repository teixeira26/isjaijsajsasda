export default class FileNotFoundError extends Error {
  constructor(message) {
    super(message);
    this.fileNotFound = true;
  }
}
