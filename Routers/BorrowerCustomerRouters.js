const express = require("express");
const router = express.Router();

const {CreateRegistration,CheckAvailability,forgotResetPassword,LoginWithPhone,completecustomerregistartion,GetCustomerDetails} = require ("../Controller/BorrowerCustomerController")


router.post("/CreateBorrower",CreateRegistration)
router.post("/check-availability", CheckAvailability);
router.post("/change-password", forgotResetPassword);
router.post("/Borrowerlogin", LoginWithPhone);

router.put("/completecustomerregistartion",completecustomerregistartion)

router.get("/GetCustomerDetails", GetCustomerDetails);

module.exports = router;


