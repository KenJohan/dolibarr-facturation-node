// paymentTypeService.js

import { get } from "./api";

export async function getPaymentTypes() {
    return await get("/setup/dictionary/payment_types");
}