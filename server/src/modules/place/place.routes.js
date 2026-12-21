import { Router } from "express";
import * as place from "./place.controller.js";

const router = Router();

router.get("/countries", place.getCountries);
router.get("/countries/:country/states", place.getStates);
router.get("/countries/:country/states/:state/cities", place.getCities);
router.get("/pincodes", place.findPincodesByCity);
router.get("/pincodes/:pincode", place.findPlaceByPincode);

export default router;
