-- 数据库初始化脚本
-- 此脚本在PostgreSQL容器首次启动时自动执行

-- 创建数据库（如果不存在）
SELECT 'CREATE DATABASE elderlycare'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'elderlycare')\gexec

-- 切换到数据库
\c elderlycare

-- 启用必要的扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 创建全文搜索配置（中文）
CREATE TEXT SEARCH CONFIGURATION chinese (COPY = simple);

-- 初始化完成提示
SELECT '数据库初始化完成' AS status;

