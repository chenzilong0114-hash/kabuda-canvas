<template>
  <div class="multiTenant">
    <section class="developmentNotice" aria-labelledby="developmentTitle">
      <div class="noticeContent">
        <h3 id="developmentTitle">Kabuda AI 企业算力网关</h3>
        <p>当前客户端已直连 Kabuda AI 多模态算力枢纽 (https://39.96.211.22/)。</p>
      </div>
    </section>
  </div>
</template>

<style lang="scss" scoped>
.multiTenant {
  padding: 0 4px 8px;

  .developmentNotice {
    border: 1px solid var(--el-border-color-light);
    border-radius: var(--el-border-radius-base);
    background: var(--el-fill-color-extra-light);

    .noticeContent {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      padding: 28px 20px;
      text-align: center;

      h3 { margin: 0; font-size: 16px; color: var(--el-text-color-primary); }
      p { margin: 0; font-size: 13px; color: var(--el-text-color-regular); line-height: 1.7; }
    }
  }
}
</style>
