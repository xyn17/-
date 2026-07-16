import { createRequire } from "node:module";
import { mkdir, readFile, rm, stat } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { _electron as electron } from "playwright";

const require = createRequire(import.meta.url);
const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDirectory, "..");
const packagedExecutable = process.env.IELTS_PACKAGED_APP;
const electronExecutable = packagedExecutable ?? require("electron");
const outputDirectory = path.resolve(
  process.argv[2] ?? path.join(projectRoot, "artifacts", "ui"),
);

await mkdir(outputDirectory, { recursive: true });
const profileDirectory = path.join(outputDirectory, "profile");
await rm(profileDirectory, { recursive: true, force: true });
const wordBank = JSON.parse(
  await readFile(path.join(projectRoot, "src", "data", "ielts-words.json"), "utf8"),
);
const firstWord = wordBank[0];
const secondWord = wordBank[1];

const consoleProblems = [];
const electronApp = await electron.launch({
  executablePath: electronExecutable,
  args: packagedExecutable
    ? [`--user-data-dir=${profileDirectory}`]
    : [projectRoot, `--user-data-dir=${profileDirectory}`],
  cwd: projectRoot,
  env: { ...process.env, VITE_DEV_SERVER_URL: "" },
});

try {
  const page = await electronApp.firstWindow();
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) {
      consoleProblems.push(`${message.type()}: ${message.text()}`);
    }
  });
  page.on("pageerror", (error) => consoleProblems.push(`pageerror: ${error.message}`));

  await page.getByRole("heading", { name: "IELTS Workbench" }).waitFor();
  await page.getByRole("button", { name: "学习模式", exact: true }).click();
  await page.getByRole("region", { name: "学习模式" }).waitFor();
  await page.getByLabel("抄写英文单词").waitFor();
  await page.getByRole("button", { name: "播放单词语音" }).click();
  await page.getByRole("button", { name: "停止单词语音" }).waitFor();
  await page.getByRole("button", { name: "停止单词语音" }).click();
  await page.getByRole("button", { name: "播放单词语音" }).waitFor();
  const nativeSpeechPlayed = await page.evaluate(() =>
    window.desktop.speakEnglish("ability"),
  );
  if (!nativeSpeechPlayed) {
    throw new Error("Windows System.Speech playback did not complete successfully.");
  }

  const defaultScreenshot = path.join(outputDirectory, "ielts-workbench-default.png");
  await page.screenshot({ path: defaultScreenshot });

  if (await page.evaluate(() => document.documentElement.dataset.theme) !== "dark") {
    throw new Error("The default theme should be dark.");
  }
  await page.getByRole("button", { name: "切换亮色模式" }).click();
  if (await page.evaluate(() => document.documentElement.dataset.theme) !== "light") {
    throw new Error("The light theme toggle did not update the document root.");
  }
  const lightScreenshot = path.join(outputDirectory, "ielts-workbench-light.png");
  await page.screenshot({ path: lightScreenshot });
  await page.reload();
  await page.getByRole("heading", { name: "IELTS Workbench" }).waitFor();
  if (await page.evaluate(() => document.documentElement.dataset.theme) !== "light") {
    throw new Error("The light theme preference was not restored after reload.");
  }
  await page.getByRole("button", { name: "切换暗色模式" }).click();
  await page.getByRole("button", { name: "学习模式", exact: true }).click();
  await page.getByRole("region", { name: "学习模式" }).waitFor();
  await page.getByLabel("抄写英文单词").waitFor();

  await electronApp.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0]?.setSize(380, 560);
  });
  await page.waitForTimeout(200);
  const compactScreenshot = path.join(outputDirectory, "ielts-workbench-compact.png");
  await page.screenshot({ path: compactScreenshot });

  await page.getByRole("button", { name: "下一个" }).scrollIntoViewIfNeeded();
  const learningActionsScreenshot = path.join(
    outputDirectory,
    "ielts-workbench-learning-actions.png",
  );
  await page.screenshot({ path: learningActionsScreenshot });
  await page.getByRole("button", { name: "跳过" }).click();
  await page.getByRole("heading", { name: secondWord.word }).waitFor();
  await page.getByRole("button", { name: "上一个" }).click();
  await page.getByRole("heading", { name: firstWord.word }).waitFor();

  await page.getByLabel("抄写英文单词").fill(firstWord.word);
  await page
    .getByLabel("抄写全部中文释义")
    .fill(firstWord.meanings.flatMap((group) => group.translations).join("；"));
  await page.getByRole("button", { name: "下一个" }).click();
  await page.getByRole("heading", { name: secondWord.word }).waitFor();
  await page.getByRole("button", { name: "跳过" }).click();
  await page.getByRole("button", { name: "打开复习模式" }).click();
  await page.getByText("根据释义默写单词").waitFor();
  await page.getByRole("button", { name: "上一个" }).waitFor();
  await page.getByRole("button", { name: "不会" }).waitFor();
  await page.getByRole("button", { name: "下一个" }).waitFor();
  const reviewScreenshot = path.join(outputDirectory, "ielts-workbench-review.png");
  await page.screenshot({ path: reviewScreenshot });
  await page.getByLabel("英文单词").fill("deliberately-wrong");
  await page.getByRole("button", { name: "下一个" }).click();
  await page.getByText("需要再看一遍").waitFor();
  await page.getByText(
    `${firstWord.word} · ${firstWord.meanings.map((group) => `${group.pos} ${group.translations.join("；")}`).join(" / ")}`,
    { exact: true },
  ).waitFor();
  await page.getByRole("button", { name: "播放单词语音" }).waitFor();
  await page.getByRole("button", { name: "我没答对" }).waitFor();
  const reviewResultScreenshot = path.join(
    outputDirectory,
    "ielts-workbench-review-result.png",
  );
  await page.getByRole("button", { name: "我没答对" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: reviewResultScreenshot });
  await page.getByRole("button", { name: "算我答对" }).click();
  await page.getByRole("button", { name: "不会" }).click();
  await page.getByText("已记为没答对").waitFor();
  await page.getByText(
    `${secondWord.word} · ${secondWord.meanings.map((group) => `${group.pos} ${group.translations.join("；")}`).join(" / ")}`,
    { exact: true },
  ).waitFor();
  if (await page.getByRole("button", { name: "算我答对" }).count() !== 0 || await page.getByRole("button", { name: "我没答对" }).count() !== 0) {
    throw new Error("The unknown-answer state should only show previous and next actions.");
  }
  const reviewUnknownScreenshot = path.join(
    outputDirectory,
    "ielts-workbench-review-unknown.png",
  );
  await page.getByRole("button", { name: "下一个" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: reviewUnknownScreenshot });
  await page.getByRole("button", { name: "下一个" }).click();
  await page.locator(".review-word strong").getByText(firstWord.word, { exact: true }).waitFor();

  const defaultSize = (await stat(defaultScreenshot)).size;
  const lightSize = (await stat(lightScreenshot)).size;
  const compactSize = (await stat(compactScreenshot)).size;
  const learningActionsSize = (await stat(learningActionsScreenshot)).size;
  const reviewSize = (await stat(reviewScreenshot)).size;
  const reviewResultSize = (await stat(reviewResultScreenshot)).size;
  const reviewUnknownSize = (await stat(reviewUnknownScreenshot)).size;
  if (defaultSize < 10_000 || lightSize < 10_000 || compactSize < 10_000 || learningActionsSize < 10_000 || reviewSize < 10_000 || reviewResultSize < 10_000 || reviewUnknownSize < 10_000) {
    throw new Error("A captured screenshot is unexpectedly small or blank.");
  }
  if (consoleProblems.length > 0) {
    throw new Error(`Renderer console is not clean:\n${consoleProblems.join("\n")}`);
  }

  console.log(
    JSON.stringify({
      defaultScreenshot,
      defaultSize,
      lightScreenshot,
      lightSize,
      compactScreenshot,
      compactSize,
      learningActionsScreenshot,
      learningActionsSize,
      reviewScreenshot,
      reviewSize,
      reviewResultScreenshot,
      reviewResultSize,
      reviewUnknownScreenshot,
      reviewUnknownSize,
      nativeSpeechPlayed,
    }),
  );
} finally {
  await electronApp.close();
}
