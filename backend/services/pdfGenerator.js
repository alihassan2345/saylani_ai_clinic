import PDFDocument from 'pdfkit';
import { PassThrough } from 'stream';
import cloudinary from '../config/cloudinary.js';

/**
 * Generate Prescription PDF
 * @param {Object} prescription - Prescription data
 * @param {Object} patient - Patient data
 * @param {Object} doctor - Doctor data
 * @returns {Promise<Buffer>} PDF buffer
 */
export const generatePrescriptionPDF = async (prescription, patient, doctor) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margins: {
          top: 50,
          bottom: 50,
          left: 50,
          right: 50,
        },
      });

      const chunks = [];
      const stream = doc.pipe(new PassThrough());

      stream.on('data', (chunk) => chunks.push(chunk));
      stream.on('end', () => resolve(Buffer.concat(chunks)));
      stream.on('error', reject);

      // Header
      doc
        .fontSize(24)
        .font('Helvetica-Bold')
        .text('PRESCRIPTION', { align: 'center' })
        .moveDown(0.5);

      // Clinic Info (simulated)
      doc
        .fontSize(12)
        .font('Helvetica')
        .text('AI Clinic Management System', { align: 'center' })
        .text('123 Healthcare Street, Medical District', { align: 'center' })
        .text('Phone: (555) 123-4567 | Email: clinic@example.com', { align: 'center' })
        .moveDown(1);

      // Prescription Number and Date
      doc
        .fontSize(10)
        .font('Helvetica')
        .text(`Prescription #: ${prescription.prescriptionNumber}`, { align: 'right' })
        .text(`Date: ${new Date(prescription.prescriptionDate).toLocaleDateString()}`, { align: 'right' })
        .moveDown(1);

      // Patient Information
      doc
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('Patient Information', { underline: true })
        .moveDown(0.3);

      doc
        .fontSize(11)
        .font('Helvetica')
        .text(`Name: ${patient.name}`)
        .text(`Age: ${patient.age} years | Gender: ${patient.gender}`)
        .text(`Blood Group: ${patient.bloodGroup || 'N/A'}`)
        .text(`Phone: ${patient.phone}`)
        .text(`Email: ${patient.email || 'N/A'}`)
        .moveDown(1);

      // Doctor Information
      doc
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('Prescribed By', { underline: true })
        .moveDown(0.3);

      doc
        .fontSize(11)
        .font('Helvetica')
        .text(`Dr. ${doctor.name}`)
        .text(`Specialization: ${doctor.specialization || 'General Practice'}`)
        .text(`License: ${doctor.licenseNumber || 'N/A'}`)
        .moveDown(1);

      // Medicines Section
      doc
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('Medications', { underline: true })
        .moveDown(0.5);

      prescription.medicines.forEach((medicine, index) => {
        const yPos = doc.y;
        
        // Medicine name with background
        doc
          .fontSize(12)
          .font('Helvetica-Bold')
          .text(`${index + 1}. ${medicine.name}`, 50, yPos, {
            width: 500,
            continued: false,
          });

        // Details
        doc
          .fontSize(11)
          .font('Helvetica')
          .text(`   Dosage: ${medicine.dosage}`, { continued: false })
          .text(`   Frequency: ${medicine.frequency}`, { continued: false })
          .text(`   Duration: ${medicine.duration}`, { continued: false });

        if (medicine.instructions) {
          doc.text(`   Instructions: ${medicine.instructions}`, { continued: false });
        }

        if (medicine.refills > 0) {
          doc.text(`   Refills: ${medicine.refills}`, { continued: false });
        }

        doc.moveDown(0.5);
      });

      // General Instructions
      if (prescription.generalInstructions) {
        doc.moveDown(0.5);
        doc
          .fontSize(14)
          .font('Helvetica-Bold')
          .text('General Instructions', { underline: true })
          .moveDown(0.3);

        doc
          .fontSize(11)
          .font('Helvetica')
          .text(prescription.generalInstructions, {
            width: 500,
            align: 'left',
          })
          .moveDown(0.5);
      }

      // Lifestyle Recommendations
      if (prescription.lifestyleRecommendations && prescription.lifestyleRecommendations.length > 0) {
        doc
          .fontSize(14)
          .font('Helvetica-Bold')
          .text('Lifestyle Recommendations', { underline: true })
          .moveDown(0.3);

        prescription.lifestyleRecommendations.forEach((rec) => {
          doc
            .fontSize(11)
            .font('Helvetica')
            .text(`• ${rec}`, { continued: false });
        });
        doc.moveDown(0.5);
      }

      // Dietary Advice
      if (prescription.dietaryAdvice) {
        doc
          .fontSize(14)
          .font('Helvetica-Bold')
          .text('Dietary Advice', { underline: true })
          .moveDown(0.3);

        doc
          .fontSize(11)
          .font('Helvetica')
          .text(prescription.dietaryAdvice, {
            width: 500,
            align: 'left',
          })
          .moveDown(0.5);
      }

      // Tests Recommended
      if (prescription.testsRecommended && prescription.testsRecommended.length > 0) {
        doc
          .fontSize(14)
          .font('Helvetica-Bold')
          .text('Recommended Tests', { underline: true })
          .moveDown(0.3);

        prescription.testsRecommended.forEach((test, index) => {
          doc
            .fontSize(11)
            .font('Helvetica')
            .text(`${index + 1}. ${test.testName}${test.reason ? ` - ${test.reason}` : ''}`, {
              continued: false,
            });
        });
        doc.moveDown(0.5);
      }

      // Warnings
      if (prescription.warnings && prescription.warnings.length > 0) {
        doc
          .fontSize(14)
          .font('Helvetica-Bold')
          .fillColor('#dc2626')
          .text('⚠ Warnings', { underline: true })
          .moveDown(0.3);

        prescription.warnings.forEach((warning) => {
          doc
            .fontSize(11)
            .font('Helvetica')
            .fillColor('#dc2626')
            .text(`• ${warning}`, { continued: false });
        });
        doc.fillColor('#000000').moveDown(0.5);
      }

      // Follow-up
      if (prescription.followUpRequired) {
        doc
          .fontSize(14)
          .font('Helvetica-Bold')
          .text('Follow-up', { underline: true })
          .moveDown(0.3);

        doc
          .fontSize(11)
          .font('Helvetica')
          .text(`Follow-up Required: ${prescription.followUpDate ? new Date(prescription.followUpDate).toLocaleDateString() : 'Yes'}`);
        
        if (prescription.followUpReason) {
          doc.text(`Reason: ${prescription.followUpReason}`);
        }
        doc.moveDown(0.5);
      }

      // Footer
      doc
        .fontSize(9)
        .font('Helvetica-Oblique')
        .fillColor('#666666')
        .text(
          'This is a computer-generated prescription. Please consult your healthcare provider for any questions.',
          { align: 'center' }
        )
        .text('This prescription is valid for 30 days from the date of issue unless otherwise specified.', {
          align: 'center',
        });

      // QR Code placeholder (in production, you could add a real QR code)
      doc
        .fontSize(8)
        .text(`Verification Code: ${prescription.prescriptionNumber}`, {
          align: 'center',
        });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * Upload PDF to Cloudinary
 * @param {Buffer} pdfBuffer - PDF buffer
 * @param {string} prescriptionId - Prescription ID
 * @returns {Promise<Object>} Cloudinary upload result
 */
export const uploadPDFTOCloudinary = async (pdfBuffer, prescriptionId) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'ai_clinic_prescriptions',
        public_id: `prescription_${prescriptionId}_${Date.now()}`,
        resource_type: 'raw',
        format: 'pdf',
      },
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      }
    );

    uploadStream.end(pdfBuffer);
  });
};

/**
 * Generate and upload prescription PDF
 * @param {Object} prescription - Prescription data
 * @param {Object} patient - Patient data
 * @param {Object} doctor - Doctor data
 * @returns {Promise<Object>} Upload result with URL
 */
export const generateAndUploadPrescription = async (prescription, patient, doctor) => {
  try {
    // Generate PDF
    const pdfBuffer = await generatePrescriptionPDF(prescription, patient, doctor);

    // Upload to Cloudinary
    const uploadResult = await uploadPDFTOCloudinary(pdfBuffer, prescription._id);

    return {
      url: uploadResult.secure_url,
      publicId: uploadResult.public_id,
      size: uploadResult.bytes,
    };
  } catch (error) {
    console.error('Error generating prescription PDF:', error);
    throw error;
  }
};

export default {
  generatePrescriptionPDF,
  uploadPDFTOCloudinary,
  generateAndUploadPrescription,
};
