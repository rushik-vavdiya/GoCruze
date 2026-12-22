import { createContext, useContext } from "react";

export const WishlistContext = createContext({ ids: [], isSaved: () => false, toggle: () => {} });

// const { ids, isSaved, toggle } = useWishlist();
export const useWishlist = () => useContext(WishlistContext);
