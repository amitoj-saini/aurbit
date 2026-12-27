import { usersApi } from "@/lib/api";
import { deleteAurbitUserCredentials } from "./storage";

export const logoutUser = async () => {
    const response = await usersApi.logout();

    await deleteAurbitUserCredentials();

    return response;
}