import { get } from "./api";

export async function getBankAccounts() {
  return await get("/bankaccounts", {
    sortfield: "rowid",
    sortorder: "ASC",
    limit: 1000,
  });
}