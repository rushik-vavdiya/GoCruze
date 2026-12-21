import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { Car } from "../car/car.model.js";
import { Location } from "../location/location.model.js";
import { Booking } from "../booking/booking.model.js";
import { Review } from "../review/review.model.js";

const router = Router();

// Public numbers for the home page
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const [cars, locations, trips, [rating]] = await Promise.all([
      Car.countDocuments({ status: { $ne: "retired" } }),
      Location.countDocuments({ active: { $ne: false } }),
      Booking.countDocuments({ status: { $ne: "cancelled" } }),
      Review.aggregate([
        { $match: { status: "published" } },
        { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } },
      ]),
    ]);

    sendResponse(res, 200, "Site stats", {
      cars,
      locations,
      trips,
      rating: rating ? Math.round(rating.average * 10) / 10 : 0,
      reviews: rating ? rating.count : 0,
    });
  })
);

export default router;
