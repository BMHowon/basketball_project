const express = require("express");
const router = express.Router();
const mainLayout = "../views/layouts/main-3.ejs";
const Game = require("../models/Game");
const asyncHandler = require("express-async-handler");

/**
 * GET /
 * [화면 1] 메인 화면 - 경기 목록 및 기능 버튼들 표시
 */
router.get(
  ["/", "/home"],
  asyncHandler(async (req, res) => {
    const locals = {
      title: "농구 시뮬레이터 홈",
    };

    // 생성된 모든 경기 데이터를 최신순으로 가져옴
    const games = await Game.find({}).sort({ createdAt: "desc" });
    res.render("index", { locals, games, layout: mainLayout });
  }),
);

/**
 * GET /game/:id
 * [화면 4] 게임 상세 정보 화면 - 게임 진행 내용 및 플레이어별 스탯 출력
 */
router.get(
  "/game/:id",
  asyncHandler(async (req, res) => {
    const game = await Game.findById(req.params.id);
    const locals = {
      title: `${game.gameName} - 경기 상세 결과`,
    };
    res.render("game-detail", { locals, game, layout: mainLayout });
  }),
);

module.exports = router;
