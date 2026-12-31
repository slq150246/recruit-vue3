<!--
  文件说明：认证页面共用外壳布局。
  实现说明：页面状态、表单校验和交互细节均保留在 script 中；接口数据统一通过 api 模块访问。
-->

<template>
  <div class="auth-page">
    <div class="auth-shell">
      <section class="auth-showcase">
        <div class="showcase-brand">
          <div class="showcase-mark"><el-icon><MagicStick /></el-icon></div>
          <span>真聘</span>
        </div>
        <div class="showcase-main">
          <div class="showcase-eyebrow">AI 驱动 · 真实优先</div>
          <h1>把时间留给<br /><span>真正在招的人。</span></h1>
          <p>让僵尸岗位、外包冒充直招和不相关推荐，从你的求职过程里消失。</p>
          <div class="showcase-list">
            <div><el-icon><CircleCheckFilled /></el-icon> 岗位 30 天无人管理自动降权</div>
            <div><el-icon><CircleCheckFilled /></el-icon> 外包 / 驻场必须如实标注</div>
            <div><el-icon><CircleCheckFilled /></el-icon> 只看直招、不感兴趣都能立刻生效</div>
            <div><el-icon><CircleCheckFilled /></el-icon> AI 初审举报，人工复核与申诉</div>
          </div>
        </div>
        <div class="showcase-foot">
          <span class="foot-dot"></span>
          真在招 · 真标注 · 真匹配
        </div>
      </section>
      <section class="auth-form-card">
        <slot />
      </section>
    </div>
  </div>
</template>

<script setup>
import { MagicStick, CircleCheckFilled } from '@element-plus/icons-vue'
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px;
  background:
    radial-gradient(circle at 12% 12%, rgba(99, 102, 241, 0.16), transparent 34%),
    radial-gradient(circle at 88% 88%, rgba(124, 58, 237, 0.12), transparent 36%),
    #f4f6fb;
}
.auth-shell {
  width: min(1120px, 100%);
  display: grid;
  grid-template-columns: 1.03fr 0.97fr;
  background: #fff;
  border-radius: 32px;
  overflow: hidden;
  box-shadow: 0 30px 80px rgba(49, 46, 129, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.85);
}
.auth-showcase {
  position: relative;
  min-height: 640px;
  padding: 46px 48px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background:
    radial-gradient(circle at 85% 15%, rgba(167, 139, 250, 0.36), transparent 34%),
    linear-gradient(145deg, #1e1b4b 0%, #312e81 55%, #4338ca 100%);
  color: #e0e7ff;
  overflow: hidden;
}
.auth-showcase::before,
.auth-showcase::after {
  content: "";
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}
.auth-showcase::before {
  width: 340px;
  height: 340px;
  right: -150px;
  top: -160px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 0 0 40px rgba(255, 255, 255, 0.03), 0 0 0 80px rgba(255, 255, 255, 0.02);
}
.auth-showcase::after {
  width: 220px;
  height: 220px;
  left: -100px;
  bottom: -110px;
  background: radial-gradient(circle, rgba(129, 140, 248, 0.35), transparent 68%);
}
.showcase-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 22px;
  font-weight: 800;
  color: #fff;
  position: relative;
  z-index: 1;
}
.showcase-mark {
  width: 38px;
  height: 38px;
  border-radius: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.13);
  border: 1px solid rgba(255, 255, 255, 0.18);
  font-size: 19px;
}
.showcase-main {
  position: relative;
  z-index: 1;
}
.showcase-eyebrow {
  font-size: 12px;
  letter-spacing: 0.14em;
  color: #a5b4fc;
  font-weight: 700;
  text-transform: uppercase;
  margin-bottom: 16px;
}
.showcase-main h1 {
  margin: 0;
  font-size: 42px;
  line-height: 1.25;
  letter-spacing: -0.035em;
  font-weight: 800;
  color: #fff;
}
.showcase-main h1 span {
  color: #c7d2fe;
}
.showcase-main p {
  margin: 18px 0 26px;
  color: #cbd5e1;
  font-size: 14px;
  line-height: 1.8;
  max-width: 430px;
}
.showcase-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.showcase-list > div {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 13px;
  color: #dbe4ff;
}
.showcase-list .el-icon {
  color: #86efac;
  font-size: 16px;
}
.showcase-foot {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #a5b4fc;
  font-size: 12px;
  letter-spacing: 0.04em;
}
.foot-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #86efac;
  box-shadow: 0 0 0 4px rgba(134, 239, 172, 0.14);
}
.auth-form-card {
  padding: 50px 52px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  background: #fff;
}
@media (max-width: 950px) {
  .auth-shell {
    grid-template-columns: 1fr;
  }
  .auth-showcase {
    min-height: 360px;
    padding: 36px 34px;
  }
  .showcase-main h1 {
    font-size: 34px;
  }
  .auth-form-card {
    padding: 36px 30px;
  }
}
</style>
