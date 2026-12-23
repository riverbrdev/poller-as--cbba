import type { JoinRaffleResult } from "@/application/raffle/join-raffle";
import { RAFFLE_ERROR_TEXT } from "@/components/raffle/messages";
import type { RaffleFormState } from "@/components/raffle/form-state";

/**
 * Traduce el resultado del caso de uso al estado del formulario. Función pura: solo devuelve textos
 * fijos de RAFFLE_ERROR_TEXT, nunca el nombre ni el celular (son datos personales).
 */
export function raffleResultToFormState(result: JoinRaffleResult): RaffleFormState {
  if (result.ok) return { joined: true };
  switch (result.error) {
    case "invalid_name":
      return { fieldErrors: { fullName: RAFFLE_ERROR_TEXT.invalidName } };
    case "invalid_phone":
      return { fieldErrors: { phone: RAFFLE_ERROR_TEXT.invalidPhone } };
    case "phone_taken":
      return { fieldErrors: { phone: RAFFLE_ERROR_TEXT.phoneTaken } };
    case "closed":
      return { error: RAFFLE_ERROR_TEXT.closed };
    case "already_participated":
      return { error: RAFFLE_ERROR_TEXT.alreadyJoined };
    case "username_required":
    case "user_not_found":
      return { error: RAFFLE_ERROR_TEXT.generic };
  }
}
