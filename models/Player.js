const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const PlayerSchema = new Schema({
  name: { type: String, required: true },
  age: { type: Number, required: true },
  gender: { type: String, required: true },
  height: { type: Number, required: true },
  weight: { type: Number, required: true },
  backNumber: { type: Number, required: true, unique: true }, // Key 역할
});

module.exports = mongoose.model("Player", PlayerSchema);
