import fs from 'node:fs';
import path from 'node:path';
import { getLogger } from 'xmcommon';

const log = getLogger(__filename);

/** 缺省的 master 文件名匹配规则（模块级常量，避免每次调用重复编译） */
const MASTER_FILE_RE = /\.master\.js$/;

/**
 * 加载指定目录下所有匹配的 master 模块
 * - 必须保持同步 require：master 的注册要早于 app.module.ts 的模块图构建
 * - 改成 import() 会变成异步，导致 master 注册晚于模块图，勿改
 * @param paramPath 目录，通常传 __dirname
 * @param paramRegExp 文件名匹配规则，缺省匹配 *.master.js
 */
function loadMaster(paramPath: string, paramRegExp: RegExp = MASTER_FILE_RE) {
    // 一次遍历完成筛选与路径拼接：只要文件、且文件名匹配
    const fileList = fs
        .readdirSync(paramPath, { withFileTypes: true })
        .filter((paramD) => paramD.isFile() && paramRegExp.test(paramD.name))
        .map((paramD) => path.join(paramPath, paramD.name));

    // 依次加载，保持顺序
    for (const fullName of fileList) {
        log.info('load master:' + fullName);
        require(fullName);
    }
}

loadMaster(__dirname);
