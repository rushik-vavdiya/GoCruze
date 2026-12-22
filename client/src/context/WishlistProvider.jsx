import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { WishlistContext } from "./WishlistContext.js";
import { useAuth } from "./AuthContext.js";
import useAuthModal from "../hooks/useAuthModal.js";
import * as wishlistApi from "../api/wishlist.api.js";
import { getErrorMessage } from "../utils/errors.js";

// Keeps the ids of the cars the user saved, so every heart button can show its state.
export default function WishlistProvider({ children }) {
  const { user } = useAuth();
  const { openAuth } = useAuthModal();
  const [ids, setIds] = useState([]);
  const userId = user ? user.id : null;

  useEffect(() => {
    if (!userId) {
      setIds([]);
      return;
    }
    wishlistApi
      .getWishlist()
      .then((result) => setIds(result.items.map((car) => car._id)))
      .catch(() => {});
  }, [userId]);

  const isSaved = (carId) => ids.includes(carId);

  const toggle = async (carId) => {
    if (!user) {
      toast("Log in to save cars");
      openAuth("login");
      return;
    }
    try {
      const result = await wishlistApi.toggleWishlist(carId);
      setIds(result.ids);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return <WishlistContext.Provider value={{ ids, isSaved, toggle }}>{children}</WishlistContext.Provider>;
}
