export default {
  message: {
    in: ['body'],
    exists: {
      options: { checkFalsy: true },
      errorMessage: 'message es requerido'
    },
    isString: {
      errorMessage: 'message debe ser string'
    },
    isLength: {
      options: { min: 1, max: 4000 },
      errorMessage: 'message debe tener entre 1 y 4000 caracteres'
    },
    trim: true
  }
};