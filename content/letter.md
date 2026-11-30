你好，

有些想法，值得离开聊天窗口，成为一封可以慢慢读的信。

这是 **Halyard 的示例正文**。这里留出足够的行距，让中文、英文和偶尔出现的代码，都能有自己的位置。你可以删掉这些文字，从一句简单的问候开始。

## 从一段文字开始

一封个人邮件不需要很热闹。清楚的标题、合适的阅读宽度，再加上熟悉的落款，就足够让人认出寄信的人。

> 把一件事讲清楚，再把下一句话留给对方。

我希望这套信笺能保留几个习惯：

- 用 **Hampe Sans** 写正文，用 **Hampe Mono** 放代码。
- 标题、引用和链接沿用 Harbor 的排版与海蓝色。
- 浅色像白天的纸张，深色适合夜间阅读。

### 也给代码留一点空间

行内代码像 `writeLetter()`，应该融在段落里；长一点的例子则单独展开：

```typescript
const letter = {
  from: 'HL',
  format: 'Markdown',
  theme: 'auto',
};

send(letter);
```

语法配色来自 Harbor。代码在构建时完成高亮，收件人不需要运行任何脚本。

## 一点近况，几条链接

| 内容 | 在这里看 |
| --- | --- |
| 字体 | [Hampe Font](https://github.com/halil-pan/hampe-font) |
| 文章排版 | [Harbor Markdown](https://github.com/halil-pan/harbor-markdown) |
| 我的主页 | [GitHub](https://github.com/halil-pan) |

---

如果读到这里，你可以直接回复这封信。好的交流，也可以从很小的一段文字开始。
