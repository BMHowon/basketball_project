const express = require("express");
const router = express.Router();
const mainLayout = "../views/layouts/main.ejs";
const Game = require("../models/Game");
const asyncHandler = require("express-async-handler");

/**
 * 로그인 검증 미들웨어
 */
const checkLogin = (req, res, next) => {
  if (!req.cookies.token) {
    return res.redirect("/login");
  }
  next();
};

/**
 * GET /
 * 메인 대시보드 화면 (로그인 필수)
 */
router.get(
  "/",
  checkLogin,
  asyncHandler(async (req, res) => {
    const locals = { title: "농구 시뮬레이터 홈" };
    const games = await Game.find({}).sort({ createdAt: "desc" });
    res.render("index", {
      locals,
      games,
      layout: mainLayout,
      isAuthPage: false,
    });
  }),
);

/**
 * GET /game/:id
 * 경기 상세 데이터 결과 리포트 화면 (로그인 필수)
 */
router.get(
  "/game/:id",
  checkLogin,
  asyncHandler(async (req, res) => {
    const game = await Game.findById(req.params.id);
    const locals = { title: `${game.gameName} - 상세 결과` };
    res.render("game-detail", {
      locals,
      game,
      layout: mainLayout,
      isAuthPage: false,
    });
  }),
);

module.exports = router;
