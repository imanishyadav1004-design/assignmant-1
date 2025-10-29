const express = require('express');
const router = express.Router();
const Patient = require('../models/Patient');
const auth = require('../middleware/auth'); // Protects all these routes

// GET /patients - Get all patients of the logged-in doctor
router.get('/', auth, async (req, res) => {
  try {
    // Only fetch patients associated with the doctorId from the JWT payload
    const patients = await Patient.find({ doctor: req.user.doctorId }).sort({ admittedDate: -1 });
    res.json(patients);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error fetching patients.');
  }
});

// POST /patients - Add a new patient record
router.post('/', auth, async (req, res) => {
  const { name, disease, wardNumber } = req.body;

  try {
    const newPatient = new Patient({
      name,
      disease,
      wardNumber,
      doctor: req.user.doctorId, // Assign patient to the logged-in doctor
    });

    const patient = await newPatient.save();
    res.status(201).json(patient);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error adding patient.');
  }
});

// PUT /patients/:id - Update patient details
router.put('/:id', auth, async (req, res) => {
  const { name, disease, wardNumber } = req.body;
  const patientFields = { name, disease, wardNumber };
  
  // Remove undefined fields if the user only updates some
  Object.keys(patientFields).forEach(key => patientFields[key] === undefined && delete patientFields[key]);

  try {
    let patient = await Patient.findById(req.params.id);

    if (!patient) return res.status(404).json({ msg: 'Patient not found.' });

    // Authorization Check: Ensure patient belongs to the current doctor
    if (patient.doctor.toString() !== req.user.doctorId) {
      return res.status(401).json({ msg: 'Not authorized to update this patient record.' });
    }

    patient = await Patient.findByIdAndUpdate(
      req.params.id,
      { $set: patientFields },
      { new: true, runValidators: true }
    );

    res.json(patient);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
        return res.status(400).json({ msg: 'Invalid Patient ID format.' });
    }
    res.status(500).send('Server Error updating patient.');
  }
});

// DELETE /patients/:id - Delete patient record
router.delete('/:id', auth, async (req, res) => {
  try {
    let patient = await Patient.findById(req.params.id);

    if (!patient) return res.status(404).json({ msg: 'Patient not found.' });

    // Authorization Check: Ensure patient belongs to the current doctor
    if (patient.doctor.toString() !== req.user.doctorId) {
      return res.status(401).json({ msg: 'Not authorized to delete this patient record.' });
    }

    await Patient.findByIdAndDelete(req.params.id);

    res.json({ msg: 'Patient record successfully deleted.' });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
        return res.status(400).json({ msg: 'Invalid Patient ID format.' });
    }
    res.status(500).send('Server Error deleting patient.');
  }
});

module.exports = router;
