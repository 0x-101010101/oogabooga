export const validateCode = (code: string | undefined) =>
  !!code && /^[a-zA-Z0-9]{8}$/.test(code)
