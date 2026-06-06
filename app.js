require("dotenv").config();
const express = require("express");
const expressLayouts = require("express-ejs-layouts");
const connectDb = require("./config/db");
const cookieParser = require("cookie-parser");

const app = express();
const port = process.env.PORT || 3000;

// DB 연결
connectDb();

// 레이아웃과 뷰 엔진 설정
app.use(expressLayouts);
app.set("view engine", "ejs");
app.set("views", "./views");

// 정적 파일
app.use(express.static("public"));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// 라우터 연결 (순서 중요: admin을 main보다 위로 배치)
app.use("/", require("./routes/admin"));
app.use("/", require("./routes/main"));

app.listen(port, () => {
  console.log(`App listening on port ${port}`);
});
