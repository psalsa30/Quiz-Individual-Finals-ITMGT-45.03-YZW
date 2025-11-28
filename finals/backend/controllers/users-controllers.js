const { v7: uuid } = require("uuid");
const { validationResult } = require("express-validator");
const HttpError = require("../models/http-error");
const User = require("../models/user");

const getUsers = async (req, res, next) => {
  let users;
  try {
    users = await User.find({}, "-password");
  } catch (err) {
    const error = new HttpError(
      "Fetching users failed, please try again later.",
      500
    );
    return next(error);
  }
  res.json({ users: users.map((user) => user.toObject({ getters: true })) });
};

const signup = async (req, res, next) => {
  console.log("--- SIGNUP REQUEST RECEIVED ---");
  console.log("Request body:", req.body);
  
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log("Validation errors:", errors.array());
    return next(
      new HttpError("Invalid inputs passed, please check your data.", 422)
    );
  }
  
  const { name, firstName, lastName, mobileNumber, email, password, places } = req.body;
  
  console.log("Extracted fields:", { name, firstName, lastName, mobileNumber, email });
  
  let existingUser;
  try {
    existingUser = await User.findOne({ email: email });
    console.log("Existing user check result:", existingUser);
  } catch (err) {
    console.error("Database error checking existing user:", err);
    const error = new HttpError(
      "Signing up failed, please try again later.",
      500
    );
    return next(error);
  }
  
  if (existingUser) {
    console.log("User already exists with email:", email);
    const error = new HttpError(
      "User exists already, please login instead.",
      422
    );
    return next(error);
  }
  
  const createdUser = new User({
    name,
    firstName,
    lastName,
    mobileNumber,
    email,
    image:
      "https://img.freepik.com/free-vector/user-circles-set_78370-4704.jpg?semt=ais_incoming&w=740&q=80",
    password,
    places,
  });
  
  console.log("Created user object:", {
    name: createdUser.name,
    firstName: createdUser.firstName,
    lastName: createdUser.lastName,
    mobileNumber: createdUser.mobileNumber,
    email: createdUser.email
  });
  
  try {
    await createdUser.save();
    console.log("User saved successfully to database");
    console.log("Saved user ID:", createdUser.id);
  } catch (err) {
    console.error("--- SIGNUP FAILED ---", err);
    const error = new HttpError("Signing up failed, please try again.", 500);
    return next(error);
  }
  
  console.log("--- SIGNUP SUCCESSFUL ---");
  res.status(201).json({ user: createdUser.toObject({ getters: true }) });
};

const login = async (req, res, next) => {
  console.log("--- LOGIN ATTEMPT ---");
  console.log("Request body received:", req.body);
  
  const { email, password } = req.body;
  
  console.log("Login attempt for email:", email);
  console.log("Password provided:", password ? "YES (hidden)" : "NO");
  
  let existingUser;
  try {
    console.log("Querying database for user with email:", email);
    existingUser = await User.findOne({ email: email });
    console.log("User query result:", existingUser ? "USER FOUND" : "USER NOT FOUND");
    
    if (existingUser) {
      console.log("Found user details:", {
        id: existingUser.id,
        name: existingUser.name,
        email: existingUser.email,
        hasPassword: !!existingUser.password
      });
      console.log("Stored password in DB:", existingUser.password);
      console.log("Password from request:", password);
      console.log("Passwords match:", existingUser.password === password);
    }
  } catch (err) {
    console.error("Database error during login:", err);
    const error = new HttpError(
      "Logging in failed, please try again later.",
      500
    );
    return next(error);
  }
  
  if (!existingUser) {
    console.log("ERROR: No user found with email:", email);
    console.log("Available users check - querying all users...");
    try {
      const allUsers = await User.find({}, "email");
      console.log("All user emails in database:", allUsers.map(u => u.email));
    } catch (err) {
      console.log("Could not fetch all users for debugging");
    }
    const error = new HttpError(
      "Invalid credentials, could not log you in.",
      401
    );
    return next(error);
  }
  
  if (existingUser.password !== password) {
    console.log("ERROR: Password mismatch!");
    console.log("Expected:", existingUser.password);
    console.log("Received:", password);
    const error = new HttpError(
      "Invalid credentials, could not log you in.",
      401
    );
    return next(error);
  }
  
  console.log("--- LOGIN SUCCESSFUL ---");
  console.log("User ID:", existingUser.id);
  
  res.json({
    message: "Logged in!",
    userId: existingUser.id,
    email: existingUser.email,
  });
};

exports.getUsers = getUsers;
exports.signup = signup;
exports.login = login;