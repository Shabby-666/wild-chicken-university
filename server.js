const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const PizZip = require('pizzip');
const Docxtemplater = require('docxtemplater');
const puppeteer = require('puppeteer');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// 格式化日期函数
function formatDate(dateString) {
    const dateObj = new Date(dateString);
    const year = dateObj.getFullYear();
    const month = dateObj.getMonth() + 1;
    const day = dateObj.getDate();
    return `${year}年${month}月${day}日`;
}

// 填充 Word 模板
function fillWordTemplate(templatePath, data) {
    const content = fs.readFileSync(templatePath, 'binary');
    const zip = new PizZip(content);
    const doc = new Docxtemplater(zip, {
        paragraphLoop: true,
        linebreaks: true,
        delimiters: { start: '[', end: ']' }
    });
    doc.render(data);
    return doc.getZip().generate({ type: 'nodebuffer', compression: 'DEFLATE' });
}

// 使用 puppeteer 将 Word 通过 HTML 渲染为 PDF
async function wordToPdf(wordBuffer, templateType) {
    // 解压 Word 获取 HTML 内容太复杂，直接用 HTML 模板渲染
    const executablePaths = [
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
    ];
    
    let executablePath = null;
    for (const p of executablePaths) {
        if (fs.existsSync(p)) {
            executablePath = p;
            break;
        }
    }
    
    if (!executablePath) {
        throw new Error('未找到 Chrome 或 Edge 浏览器');
    }
    
    const browser = await puppeteer.launch({
        headless: 'new',
        executablePath: executablePath,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    try {
        const page = await browser.newPage();
        
        // 读取 Word 文件并转换为 HTML（简化版 - 直接使用 HTML 模板）
        // 由于 Word 转 HTML 复杂，这里使用预定义的 HTML 模板
        const html = generateDiplomaHtmlFromWordStyle(wordBuffer, templateType);
        
        await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        const pdfUint8Array = await page.pdf({
            format: 'A4',
            printBackground: true,
            margin: { top: '15mm', right: '15mm', bottom: '15mm', left: '15mm' }
        });
        
        return Buffer.from(pdfUint8Array);
    } finally {
        await browser.close();
    }
}

// 生成毕业证书 HTML - 完全按照 Word 模板样式
function generateDiplomaHtmlFromWordStyle(wordBuffer, templateType) {
    // 这里应该解析 Word 文件，但为了简化，使用固定样式
    // 实际使用时可以从 Word 中提取样式
    return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        @page { size: A4; margin: 0; }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: "Times New Roman", SimSun, serif;
            width: 210mm;
            height: 297mm;
            background: #fff;
        }
        .page {
            width: 100%;
            height: 100%;
            padding: 20mm;
            position: relative;
        }
        /* 这里应该使用从 Word 模板提取的背景图 */
        .content {
            position: relative;
            z-index: 1;
            padding: 40mm 20mm;
        }
    </style>
</head>
<body>
    <div class="page">
        <div class="content">
            <p>Word 模板渲染</p>
        </div>
    </div>
</body>
</html>`;
}

// 生成录取通知书 PDF - 使用 Word 模板
app.post('/generate-docx', async (req, res) => {
    try {
        const { studentName, admissionDate, major, startDate, enrollDate } = req.body;
        
        if (!studentName) {
            return res.status(400).json({ error: '请输入姓名' });
        }
        
        // 填充 Word 模板
        const templatePath = path.join(__dirname, '录取通知书模板.docx');
        const data = {
            '年月日': formatDate(admissionDate),
            '全名': studentName,
            '专业': major || '摸鱼学',
            '开学日期': formatDate(startDate || admissionDate),
            '入学日期': formatDate(enrollDate || admissionDate)
        };
        
        console.log('生成录取通知书:', data);
        
        const wordBuffer = fillWordTemplate(templatePath, data);
        
        // 直接返回 Word 文件
        const filename = encodeURIComponent(`野鸡大学录取通知书_${studentName}.docx`);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"; filename*=UTF-8''${filename}`);
        res.setHeader('Content-Length', wordBuffer.length);
        
        res.send(wordBuffer);
        
    } catch (error) {
        console.error('生成录取通知书失败:', error);
        res.status(500).json({ error: '生成录取通知书失败: ' + error.message });
    }
});

// 生成毕业证书 PDF - 使用 Word 模板
app.post('/generate-diploma', async (req, res) => {
    try {
        const { studentName, gender, birthDate, enrollDate, graduateDate, major } = req.body;
        
        if (!studentName) {
            return res.status(400).json({ error: '请输入姓名' });
        }
        
        // 填充 Word 模板
        const templatePath = path.join(__dirname, '毕业证模板.docx');
        const data = {
            '全名': studentName,
            '性别': gender || '男',
            '出生日期': formatDate(birthDate),
            '入学日期': formatDate(enrollDate),
            '毕业日期': formatDate(graduateDate),
            '专业': major || '摸鱼学'
        };
        
        console.log('生成毕业证书:', data);
        
        const wordBuffer = fillWordTemplate(templatePath, data);
        
        // 直接返回 Word 文件（用户可以自己转 PDF）
        const filename = encodeURIComponent(`野鸡大学毕业证书_${studentName}.docx`);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"; filename*=UTF-8''${filename}`);
        res.setHeader('Content-Length', wordBuffer.length);
        
        res.send(wordBuffer);
        
    } catch (error) {
        console.error('生成毕业证书失败:', error);
        res.status(500).json({ error: '生成毕业证书失败: ' + error.message });
    }
});

app.listen(PORT, () => {
    console.log(`服务器运行在 http://localhost:${PORT}`);
    console.log('按 Ctrl+C 停止服务器');
});
