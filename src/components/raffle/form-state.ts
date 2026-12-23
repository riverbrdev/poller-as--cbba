// Estado que devuelve la acción del formulario de participación (useActionState).
export type RaffleFormState = {
  /** Mensaje general (sorteo cerrado, ya participaste, error general...). */
  error?: string;
  /** Errores bajo cada campo. */
  fieldErrors?: {
    fullName?: string;
    phone?: string;
  };
  /** true cuando la participación quedó registrada. */
  joined?: boolean;
};

export const INITIAL_RAFFLE_FORM_STATE: RaffleFormState = {};
