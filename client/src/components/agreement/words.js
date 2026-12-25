// The state of an agreement: [badge colour (a StatusBadge status), words]
export const AGREEMENT = {
  none: ["missing", "No agreement yet"],
  draft: ["pending", "Not signed"],
  accepted: ["pending", "Accepted, not signed"],
  issued: ["partial", "Waiting for customer"],
  signed: ["verified", "Signed"],
  void: ["cancelled", "Booking cancelled"],
};
