# usage-bar

Claude Code の入力欄の上に、利用枠（5時間・週）の使用率と回復する時刻を、細いバーで常に表示します。

```
利用枠 5時間 █░░░░░░░░░ 12%（12/8 13:00に回復） ｜ 週 ███░░░░░░░ 30%（12/10 21:00に回復）
```

- 使用率が60%以上で黄色、85%以上で赤になります。
- 回復の時刻は日本時間で表示します。
- 利用枠の情報は Claude Code が持っているものを読むだけで、外部には何も送りません。

## 入れ方

ターミナルの Claude Code で：

```
/plugin install usage-bar --marketplace cc-mods-lab/usage-bar
```

「Add marketplace?」と聞かれたら `y`、入れる範囲は一番上（user）のまま Enter を押します。

シェル（PowerShell など）から入れる場合：

```
claude plugin install usage-bar --marketplace cc-mods-lab/usage-bar
```

デスクトップアプリ（`/plugin` が使えない画面）の場合：入力欄の横の「+」→「Plugins」→「Add marketplace」に `cc-mods-lab/usage-bar` を入れ、「Add plugin」で usage-bar を選びます。

入れた後に始めたセッションから表示されます。すでに開いているセッションでは `/reload-plugins` で表示されます。
