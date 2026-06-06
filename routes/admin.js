const express = require("express");
const router = express.Router();
const asyncHandler = require("express-async-handler");
const adminLayout = "../views/layouts/admin";
const adminLayout2 = "../views/layouts/admin-nologout";
const bcrypt = require("bcrypt");
const User = require("../models/User");
const Player = require("../models/Player");
const Game = require("../models/Game");
const jwt = require("jsonwebtoken");
const jwtSecret = process.env.JWT_SECRET;

/**
 * Check Login (토큰 검증 미들웨어)
 */
const checkLogin = (req, res, next) => {
  const token = req.cookies.token;

  if (!token) {
    res.redirect("/admin");
  } else {
    try {
      const decoded = jwt.verify(token, jwtSecret);
      req.userId = decoded.userId;
      next();
    } catch (error) {
      res.redirect("/admin");
    }
  }
};

/**
 * GET /admin (로그인 화면)
 */
router.get(
  "/admin",
  asyncHandler(async (req, res) => {
    const locals = {
      title: "관리자 로그인",
    };
    res.render("admin/index", { locals, layout: adminLayout2 });
  }),
);

/**
 * POST /admin
 * 관리자 로그인 체크 (admin / 1234 하드코딩 버전)
 */
router.post(
  "/admin",
  asyncHandler(async (req, res) => {
    const { username, password } = req.body;

    // 1. 아이디와 비밀번호를 하드코딩으로 검증
    if (username === "admin" && password === "1234") {
      // 2. 가상의 유저 ID 혹은 고정된 문자열로 JWT 토큰 생성 (보내주신 구조 유지)
      // 하드코딩 로그인이므로 DB 조회 없이 고정된 더미 ID("adminUser")를 토큰에 주입합니다.
      const token = jwt.sign({ userId: "adminUser" }, jwtSecret);

      // 3. 토큰을 쿠키에 저장
      res.cookie("token", token, { httpOnly: true });

      // 4. 로그인 성공 후 메인 화면으로 이동
      return res.redirect("/");
    } else {
      // 아이디나 비밀번호가 틀렸을 때 예외 처리
      return res
        .status(401)
        .json({ message: "아이디 또는 비밀번호가 일치하지 않습니다." });
    }
  }),
);

/**
 * GET /logout (로그아웃)
 */
router.get("/logout", (req, res) => {
  res.clearCookie("token");
  res.redirect("/");
});

/**
 * GET /players
 * [화면 2] 플레이어 정보 입력 및 보기 화면 (로그인 필수)
 */
router.get(
  "/players",
  checkLogin,
  asyncHandler(async (req, res) => {
    const locals = {
      title: "플레이어 정보 관리",
    };
    const players = await Player.find({}).sort({ backNumber: 1 });
    res.render("admin/players", { locals, players, layout: adminLayout });
  }),
);

/**
 * POST /players/add
 * [화면 2 기능] 플레이어 등록 실행 (등번호를 Key로 사용)
 */
router.post(
  "/players/add",
  checkLogin,
  asyncHandler(async (req, res) => {
    const { name, age, gender, height, weight, backNumber } = req.body;

    const newPlayer = new Player({
      name,
      age,
      gender,
      height,
      weight,
      backNumber,
    });

    await Player.create(newPlayer);
    res.redirect("/players");
  }),
);

/**
 * GET /game/create
 * [화면 3] 게임 데이터 입력 화면 (로그인 필수)
 */
router.get(
  "/game/create",
  checkLogin,
  asyncHandler(async (req, res) => {
    const locals = {
      title: "새 경기 대진 만들기",
    };
    const players = await Player.find({}).sort({ backNumber: 1 });
    res.render("admin/game-create", { locals, players, layout: adminLayout });
  }),
);

/**
 * POST /game/create
 * [화면 3 기능] 농구 경기 4쿼터 시뮬레이션 데이터 자동 가공 및 저장
 */
router.post(
  "/game/create",
  checkLogin,
  asyncHandler(async (req, res) => {
    const { gameName, teamAName, teamBName, teamAPlayers, teamBPlayers } =
      req.body;

    // 농구 전문 스탯 난수 자동 생성 헬퍼 함수
    const simulateStats = async (playerIds) => {
      const stats = [];
      const ids = Array.isArray(playerIds) ? playerIds : [playerIds];

      for (let id of ids) {
        if (!id) continue;
        const player = await Player.findById(id);
        if (player) {
          stats.push({
            backNumber: player.backNumber,
            name: player.name,
            points: Math.floor(Math.random() * 21) + 4, // 득점: 4~24점
            assists: Math.floor(Math.random() * 8) + 1, // 어시스트: 1~8개
            rebounds: Math.floor(Math.random() * 10) + 2, // 리바운드: 2~11개
            steals: Math.floor(Math.random() * 5), // 스틸: 0~4개
            blocks: Math.floor(Math.random() * 4), // 블록: 0~3개
          });
        }
      }
      return stats;
    };

    const teamAData = await simulateStats(teamAPlayers);
    const teamBData = await simulateStats(teamBPlayers);

    const newGame = new Game({
      gameName: gameName || "정기 매치",
      teamAName: teamAName || "팀 A",
      teamBName: teamBName || "팀 B",
      teamAPlayers: teamAData,
      teamBPlayers: teamBData,
    });

    const savedGame = await Game.create(newGame);
    res.json({ success: true, gameId: savedGame._id });
  }),
);

module.exports = router;
