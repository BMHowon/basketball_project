const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// 개별 플레이어의 경기 기록 스탯 구조
const PlayerStatSchema = new Schema({
  backNumber: { type: Number, required: true },
  name: { type: String, required: true },
  points: { type: Number, default: 0 }, // 득점
  assists: { type: Number, default: 0 }, // 어시스트
  rebounds: { type: Number, default: 0 }, // 리바운드
  steals: { type: Number, default: 0 }, // 스틸
  blocks: { type: Number, default: 0 }, // 블록슛
});

const GameSchema = new Schema({
  gameName: { type: String, required: true },
  teamAName: { type: String, required: true },
  teamBName: { type: String, required: true },
  // 5명씩 구성될 팀원 스탯 배열
  teamAPlayers: [PlayerStatSchema],
  teamBPlayers: [PlayerStatSchema],
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Game", GameSchema);
