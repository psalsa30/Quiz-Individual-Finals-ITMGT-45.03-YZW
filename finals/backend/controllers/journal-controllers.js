const { v7: uuid } = require("uuid");
const { validationResult } = require("express-validator");
const getCoordsForAddress = require("../util/geocode");
const Journal = require("../models/journal");
const HttpError = require("../models/http-error");

const getEntryById = async (req, res, next) => {
  const entryId = req.params.pid;
  
  console.log("--- GET ENTRY BY ID ---");
  console.log("Entry ID:", entryId);
  
  let entry;
  try {
    entry = await Journal.findById(entryId);
    console.log("Entry found:", entry ? "YES" : "NO");
  } catch (err) {
    console.error("Database error:", err);
    const error = new HttpError(
      "Something went wrong, could not find an entry.",
      500
    );
    return next(error);
  }

  if (!entry) {
    console.log("Entry not found for ID:", entryId);
    const error = new HttpError(
      "Could not find an entry for the provided id.",
      404
    );
    return next(error);
  }

  console.log("Returning entry:", entry.headline);
  res.json({ entry: entry.toObject({ getters: true }) });
};

const getEntriesByUserId = async (req, res, next) => {
  const userId = req.params.uid;
  
  console.log("--- FETCHING ENTRIES FOR USER ---");
  console.log("User ID from request params:", userId);
  console.log("Request URL:", req.url);
  
  let entries;
  try {
    console.log("Querying database with filter:", { author: userId });
    entries = await Journal.find({ author: userId });
    console.log("Database query completed");
    console.log("Number of entries found:", entries ? entries.length : 0);
    console.log("Entries found:", entries);
    
    if (entries && entries.length > 0) {
      console.log("Sample entry authors:", entries.map(e => ({
        id: e.id,
        headline: e.headline,
        author: e.author
      })));
      console.log("Does userId match entry.author?", entries[0].author.toString() === userId);
    } else {
      console.log("No entries found - checking all entries in database...");
      const allEntries = await Journal.find({});
      console.log("Total entries in database:", allEntries.length);
      if (allEntries.length > 0) {
        console.log("All entry authors:", allEntries.map(e => ({
          headline: e.headline,
          author: e.author
        })));
      }
    }
  } catch (err) {
    console.error("Database error fetching entries:", err);
    const error = new HttpError(
      "Fetching entries failed, please try again later",
      500
    );
    return next(error);
  }

  // FIXED: Remove the problematic if block that might cause issues
  // Just return the entries array, even if empty
  console.log("Sending response with", entries.length, "entries");
  res.json({
    entries: entries.map((entry) => entry.toObject({ getters: true })),
  });
};

const createEntry = async (req, res, next) => {
  console.log("--- CREATE ENTRY REQUEST ---");
  console.log("Request body:", req.body);
  
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log("Validation errors:", errors.array());
    return next(
      new HttpError("Invalid inputs passed, please check your data.", 422)
    );
  }

  const { headline, journalText, locationName, author } = req.body;
  
  console.log("Creating entry with author ID:", author);
  console.log("Author ID type:", typeof author);

  let coordinates;
  try {
    coordinates = await getCoordsForAddress(locationName);
    console.log("Coordinates obtained:", coordinates);
  } catch (error) {
    console.error("Geocoding error:", error);
    return next(error);
  }

  const createdEntry = new Journal({
    headline,
    journalText,
    photo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSpPkm3Hhfm2fa7zZFgK0HQrD8yvwSBmnm_Gw&s",
    locationName,
    coordinates: {
        latitude: coordinates.lat, 
        longitude: coordinates.lng
    },
    author,
  });

  console.log("Entry object created with author:", createdEntry.author);
  console.log("Author type:", typeof createdEntry.author);

  try {
    await createdEntry.save();
    console.log("Entry saved to database successfully");
    console.log("Saved entry ID:", createdEntry.id);
    console.log("Saved entry author:", createdEntry.author);
  } catch (err) {
    console.error("Database save error:", err);
    const error = new HttpError("Creating entry failed, please try again", 500);
    return next(error);
  }

  console.log("--- ENTRY CREATED SUCCESSFULLY ---");
  res.status(201).json({ entry: createdEntry });
};

const updateEntry = async (req, res, next) => {
  console.log("--- UPDATE ENTRY REQUEST ---");
  console.log("Entry ID:", req.params.pid);
  console.log("Request body:", req.body);
  
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log("Validation errors:", errors.array());
    return next(
      new HttpError("Invalid inputs passed, please check your data.", 422)
    );
  }

  const { headline, journalText } = req.body;
  const entryId = req.params.pid;

  let entry;
  try {
    entry = await Journal.findById(entryId);
    console.log("Found entry:", entry ? entry.headline : "NOT FOUND");
  } catch (err) {
    console.error("Database find error:", err);
    const error = new HttpError(
      "Something went wrong, could not update entry.",
      500
    );
    return next(error); 
  }

  if (!entry) {
    console.log("Entry not found for ID:", entryId);
    return next(new HttpError("Could not find entry for this id.", 404));
  }

  entry.headline = headline;
  entry.journalText = journalText;
  
  console.log("Updated entry object (before save):", {
    headline: entry.headline,
    journalText: entry.journalText
  });

  try {
    await entry.save();
    console.log("Entry saved to database successfully");
  } catch (err) {
    console.error("Database save error:", err);
    const error = new HttpError(
      "Something went wrong, could not update entry.",
      500
    );
    return next(error);
  }

  console.log("--- ENTRY UPDATED SUCCESSFULLY ---");
  res.status(200).json({ entry: entry.toObject({ getters: true }) });
};

const deleteEntry = async (req, res, next) => {
  console.log("--- DELETE ENTRY REQUEST ---");
  console.log("Entry ID:", req.params.pid);
  
  const entryId = req.params.pid;

  let entry;
  try {
    entry = await Journal.findById(entryId);
    console.log("Found entry:", entry ? entry.headline : "NOT FOUND");
  } catch (err) {
    console.error("Database find error:", err);
    const error = new HttpError(
      "Something went wrong, could not delete entry.",
      500
    );
    return next(error);
  }

  if (!entry) {
    console.log("Entry not found for ID:", entryId);
    return next(new HttpError("Could not find entry for this id.", 404));
  }

  try {
    await entry.deleteOne();
    console.log("Entry deleted from database successfully");
  } catch (err) {
    console.error("Database delete error:", err);
    const error = new HttpError(
      "Something went wrong, could not delete entry.",
      500
    );
    return next(error);
  }

  console.log("--- ENTRY DELETED SUCCESSFULLY ---");
  res.status(200).json({ message: "Deleted entry." });
};

exports.getEntryById = getEntryById;
exports.getEntriesByUserId = getEntriesByUserId;
exports.createEntry = createEntry;
exports.updateEntry = updateEntry;
exports.deleteEntry = deleteEntry;
