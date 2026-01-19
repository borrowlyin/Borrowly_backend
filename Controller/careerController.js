// controllers/careerController.js
const { careersignedurl } = require("../utils/GCP/careerurlgeneration");
const transporter = require("../config/mailer");
const careerTemplate = require("../utils/MailTemplets/careerTemplate");
const crypto = require("crypto");
const CareerApplication = require("../Model/CareerApplication");
const { Op } = require("sequelize");

exports.getCareerSignedUrl = async (req, res) => {
    try {
        const generatedUserId = crypto.randomUUID();
        const cv = await careersignedurl(generatedUserId, "pdf");

        if (!cv?.uploadUrl || !cv?.publicUrl) {
            throw new Error("Failed to generate signed URLs");
        }

        res.status(200).json({
            success: true,
            generatedUserId,
            signedUrl: cv,
        });
    } catch (error) {
        console.error("Error generating career signed URL:", error);
        res.status(500).json({ success: false, message: "Failed to generate signed URL" });
    }
};

exports.createCareerApplication = async (req, res) => {
    try {
        const { generatedUserId, firstName, lastName, email, phone, cvUrl, assistance, privacy, jobRole, team, location } = req.body;

        const existing = await CareerApplication.findOne({
            where: {
                email,
                phone,
                jobRole,
                status: "Pending"
            }
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: `You have already applied for the job role "${jobRole}" with this email and phone number.`,
                application: existing,
            });
        }

        const newApplication = await CareerApplication.create({
            generatedUserId,
            firstName,
            lastName,
            email,
            phone,
            cvUrl,
            assistance,
            privacy,
            jobRole,
            team,
            location,
            status: "Pending",
        });

        res.status(201).json({ success: true, data: newApplication });

    } catch (error) {
        console.error("Error creating career application:", error);
        res.status(500).json({ success: false, message: "Failed to create career application" });
    }
};

exports.getAllCareerApplications = async (req, res) => {
    try {
        const applications = await CareerApplication.findAll({
            order: [["createdAt", "DESC"]],
        });
        res.status(200).json({ success: true, data: applications });
    } catch (error) {
        console.error("Error fetching career applications:", error);
        res.status(500).json({ success: false, message: "Failed to fetch career applications" });
    }
};

exports.updateCareerStatus = async (req, res) => {
    const { id } = req.params;        
    const { status } = req.body; 

    try {
       
        const application = await CareerApplication.findOne({ where: { id } });
        if (!application)
            return res.status(404).json({ success: false, message: "Application not found" });

        application.status = status;
        await application.save();

        if (["selected", "rejected"].includes(status.toLowerCase())) {
            const emailHtml = careerTemplate(
                `${application.firstName} ${application.lastName}`,
                application.jobRole,
                status
            );

            await transporter.sendMail({
                from: `"Borrowly" <${process.env.MAIL_USER}>`,
                to: application.email,
                subject: `Your Borrowly Application Status: ${status}`,
                html: emailHtml,
            });
        }

        res.json({ success: true, data: application });
    } catch (err) {
        console.error("Error updating status or sending email:", err);
        res.status(500).json({ success: false, message: "Failed to update status" });
    }
};


