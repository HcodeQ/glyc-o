import { create } from "zustand"

interface UserState {
    name: string
    email: string | undefined
    profilePicture:string
    setUser: (user: { name: string; email: string | undefined; profilePicture:string }) => void
    clearUser: () => void
}

export const useUserStore = create<UserState>((set) => ({
    name: "",
    email: "",
    profilePicture: "",
    setUser: (user) => set(user),
    clearUser: () => set({ name: "", email: "", profilePicture: "" }),
}))