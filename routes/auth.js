const express = require("express");
const router = express.Router();
const asyncHandler = require("express-async-handler");
const bcrypt = require("bcrypt");
const User = require("../models/User");
const Player = require("../models/Player");
const Game = require("../models/Game");
const jwt = require("jsonwebtoken");
const jwtSecret = process.env.JWT_SECRET;

// 레이아웃 파일 통일
const mainLayout = "../views/layouts/main-3.ejs";

/**
 * 로그인 검증 미들웨어 (토큰 없으면 로그인 창으로)
 */
const checkLogin = (req, res, next) => {
  const token = req.cookies.token;
  if (!token) {
    return res.redirect("/login");
  }
  try {
    const decoded = jwt.verify(token, jwtSecret);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    res.clearCookie("token");
    return res.redirect("/login");
  }
};

/**
 * GET /login (로그인 화면)
 */
router.get(
  "/login",
  asyncHandler(async (req, res) => {
    const locals = { title: "로그인" };
    // 로그인 안 한 상태이므로 헤더/네비게이션이 없는 전용 뷰를 그리거나 mainLayout을 공유합니다.
    res.render("login", { locals, layout: mainLayout, isAuthPage: true });
  }),
);

/**
 * POST /login (로그인 처리)
 */
router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { username, password } = req.body;
    const user = await User.findOne({ username });

    if (!user) {
      return res
        .status(401)
        .send(
          "<script>alert('존재하지 않는 아이디입니다.'); history.back();</script>",
        );
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res
        .status(401)
        .send(
          "<script>alert('비밀번호가 틀렸습니다.'); history.back();</script>",
        );
    }

    // JWT 토큰 발급
    const token = jwt.sign({ userId: user._id }, jwtSecret);
    res.cookie("token", token, { httpOnly: true });
    res.redirect("/");
  }),
);

/**
 * GET /register (회원가입 화면)
 */
router.get(
  "/register",
  asyncHandler(async (req, res) => {
    const locals = { title: "회원가입" };
    res.render("register", { locals, layout: mainLayout, isAuthPage: true });
  }),
);

/**
 * POST /register (회원가입 처리)
 */
router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const { username, password } = req.body;

    try {
      const existingUser = await User.findOne({ username });
      if (existingUser) {
        return res
          .status(400)
          .send(
            "<script>alert('이미 사용 중인 아이디입니다.'); history.back();</script>",
          );
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      await User.create({ username, password: hashedPassword });

      res.send(
        "<script>alert('회원가입이 완료되었습니다! 로그인해 주세요.'); location.href='/login';</script>",
      );
    } catch (error) {
      res.status(500).send("회원가입 중 오류가 발생했습니다.");
    }
  }),
);

/**
 * GET /logout (로그아웃)
 */
router.get("/logout", (req, res) => {
  res.clearCookie("token");
  res.redirect("/login");
});

/**
 * GET /players (플레이어 정보 보기 + 추가 양식 통합)
 */
router.get(
  "/players",
  checkLogin,
  asyncHandler(async (req, res) => {
    const locals = { title: "플레이어 로스터 관리" };
    const players = await Player.find({}).sort({ backNumber: 1 });
    res.render("players", {
      locals,
      players,
      layout: mainLayout,
      isAuthPage: false,
    });
  }),
);

/**
 * POST /players/add (플레이어 추가 기능)
 */
router.post(
  "/players/add",
  checkLogin,
  asyncHandler(async (req, res) => {
    const { name, age, gender, height, weight, backNumber } = req.body;
    try {
      await Player.create({ name, age, gender, height, weight, backNumber });
      res.redirect("/players");
    } catch (error) {
      res
        .status(400)
        .send(
          "<script>alert('등록 실패: 등번호가 중복되었거나 데이터가 올바르지 않습니다.'); history.back();</script>",
        );
    }
  }),
);

/**
 * GET /game/create (경기 만들기 화면)
 */
router.get(
  "/game/create",
  checkLogin,
  asyncHandler(async (req, res) => {
    const locals = { title: "새 경기 대진 만들기" };
    const players = await Player.find({}).sort({ backNumber: 1 });
    res.render("game-create", {
      locals,
      players,
      layout: mainLayout,
      isAuthPage: false,
    });
  }),
);

/**
 * POST /game/create (4쿼터 농구 스탯 시뮬레이션 연산 및 저장)
 */
router.post(
  "/game/create",
  checkLogin,
  asyncHandler(async (req, res) => {
    const { gameName, teamAName, teamBName, teamAPlayers, teamBPlayers } =
      req.body;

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
            points: Math.floor(Math.random() * 21) + 4, // 4~24점
            assists: Math.floor(Math.random() * 8) + 1, // 1~8어시
            rebounds: Math.floor(Math.random() * 10) + 2, // 2~11리바
            steals: Math.floor(Math.random() * 5), // 0~4스틸
            blocks: Math.floor(Math.hidden || Math.random() * 4), // 0~3블록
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
