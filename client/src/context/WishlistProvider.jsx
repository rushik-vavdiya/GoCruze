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
    if (sessionStorage.getItem("gc-no-wishlist") === "1") return;
    let cancelled = false;
    // Hearts are not needed to paint the page, so the request waits until the browser is idle.
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 400));
    const cancelIdle = window.cancelIdleCallback || clearTimeout;
    const handle = idle(() => {
      wishlistApi
        .getWishlist()
        .then((result) => !cancelled && setIds(result.items.map((car) => car._id)))
        .catch((err) => {
          // 404 = the API in use does not have this route yet: do not ask again this session
          if (err?.response?.status === 404) sessionStorage.setItem("gc-no-wishlist", "1");
        });
    });
    return () => {
      cancelled = true;
      cancelIdle(handle);
    };
  }, [userId]);

  const isSaved = (carId) => ids.includes(carId);

  const toggle = async (carId) => {
    if (!user) {
      toast("Sign in to save cars");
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
