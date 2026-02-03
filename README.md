# 野鸡大学毕业证生成器

一个有趣的毕业证书和录取通知书生成器。

## 功能

- 🎓 生成野鸡大学毕业证书（Word 格式）
- 📨 生成录取通知书（Word 格式）
- 📝 自定义姓名、专业、日期等信息
- 🎮 毕业考试人机验证

## 技术栈

- Node.js + Express
- Docxtemplater（Word 模板填充）
- Tailwind CSS

## 安装

```bash
npm install
```

## 运行

```bash
npm start
```

然后访问 http://localhost:3000

## 模板说明

- `毕业证模板.docx` - 毕业证书 Word 模板
- `录取通知书模板.docx` - 录取通知书 Word 模板

模板中使用 `[占位符]` 格式，如 `[全名]`、`[专业]` 等。

## 部署

### 使用 Vercel

```bash
npm i -g vercel
vercel
```

### 使用 Railway/Render

支持 Docker 部署，可安装 LibreOffice 实现 PDF 转换。

## 许可证

MIT
