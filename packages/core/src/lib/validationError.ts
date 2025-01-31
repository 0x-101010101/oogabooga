import { Value } from '@sinclair/typebox/value'
import type { TSchema } from 'elysia'
import { ElysiaCustomStatusResponse, mapValueError } from 'elysia/error'
import type { TypeCheck } from 'elysia/type-system'

/**
 * Ooga Booga wrapper for Elysia ValidationError to handle custom Type peroper error throws
 *
 * This class extends the built-in `Error` and adds additional fields and logic to manage validation errors,
 * including custom error messages, error paths, and detailed information about the schema and validation process.
 * It is used internally by Elysia when a validation failure occurs and can be customized to include more detailed
 * error messages in non-production environments.
 *
 * @example
 * ```ts
 * const error = new ValidationError(
 *   'typeName',        // The type of the value being validated
 *   validator,         // The schema validator or type check function
 *   invalidValue       // The invalid value that failed the validation
 * );
 * ```
 *
 * @extends Error
 */
export class ValidationError extends Error {
  code = 'VALIDATION'
  status = 422

  constructor(
    public type: string,
    public validator: TSchema | TypeCheck<any>,
    public value: unknown,
  ) {
    if (
      value &&
      typeof value === 'object' &&
      value instanceof ElysiaCustomStatusResponse
    )
      value = value.response

    const error =
      'Errors' in validator
        ? validator.Errors(value).First()
        : Value.Errors(validator, value).First()

    const customError =
      error?.schema?.message || error?.schema?.error !== undefined
        ? typeof error.schema.error === 'function'
          ? error.schema.error({
              type,
              validator,
              value,
              get errors() {
                return [...validator.Errors(value)].map(mapValueError)
              },
            })
          : error?.schema.error
        : undefined

    const accessor = error?.path || 'root'
    let message = ''

    if (customError !== undefined) {
      message =
        typeof customError === 'object'
          ? JSON.stringify(customError)
          : `${customError}`
    } else {
      // @ts-ignore private field
      const schema = validator?.schema ?? validator
      const errors =
        'Errors' in validator
          ? [...validator.Errors(value)].map(mapValueError)
          : [...Value.Errors(validator, value)].map(mapValueError)

      let expected

      try {
        expected = Value.Create(schema)
      } catch (error) {
        expected = {
          type: 'Could not create expected value',
          // @ts-expect-error
          message: error?.message,
          error,
        }
      }

      message = JSON.stringify(
        {
          type: 'validation',
          on: type,
          summary: mapValueError(error).summary,
          property: accessor,
          message: error?.message,
          expected,
          found: value,
          errors,
        },
        null,
        2,
      )
    }

    super(message)

    // Set the prototype chain correctly for instanceof checks
    Object.setPrototypeOf(this, ValidationError.prototype)
  }
}
