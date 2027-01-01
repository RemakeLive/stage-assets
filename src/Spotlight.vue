<script setup lang="ts">
import { computed, ref } from 'vue'
import { featured, engine } from './library.js'
import type { Project } from './catalog.js'
import Icon from './Icon.vue'
const props = defineProps<{ downloads: Project[] }>()
const position = ref(0)
const slide = computed(() => featured[position.value])
const project = computed(() => props.downloads.find((p) => p.id === slide.value.id))
function step(delta: number) {
  position.value = (position.value + delta + featured.length) % featured.length
}
</script>
<template>
  <section
    class="spotlight"
    aria-label="Featured projects"
    aria-roledescription="carousel"
    :class="slide.tone"
    @keydown.left.prevent="step(-1)"
    @keydown.right.prevent="step(1)"
  >
    <div class="pitch">
      <div class="eyebrow"><Icon name="star" />Featured project</div>
      <div aria-live="polite" aria-atomic="true">
        <h1 :class="{ wide: slide.title.length > 7 }">{{ slide.title }}</h1>
        <p>{{ slide.caption }}</p>
      </div>
      <div class="actions">
        <a class="primary" :href="engine + '#' + slide.id" target="_blank" rel="noopener"
          >Open in Stage <Icon name="launch"
        /></a>
        <a
          v-if="project"
          class="save"
          :href="'./assets/' + project.file"
          :download="project.file"
          :aria-label="'Download ' + slide.title + ' project'"
          :title="'Stage JSON · ' + (project.bytes / 1048576).toFixed(1) + ' MiB'"
          ><Icon name="download"
        /></a>
      </div>
      <div class="pager">
        <button aria-label="Previous project" @click="step(-1)"><Icon name="prev" /></button>
        <button aria-label="Next project" @click="step(1)"><Icon name="next" /></button>
        <span>0{{ position + 1 }}</span>
        <div class="track">
          <i
            :style="{ width: 100 / featured.length + '%', transform: 'translateX(' + position * 100 + '%)' }"
          ></i>
        </div>
        <span>0{{ featured.length }}</span>
      </div>
    </div>
    <a
      class="cover"
      :href="engine + '#' + slide.id"
      target="_blank"
      rel="noopener"
      :aria-label="'Open ' + slide.title + ' in Stage'"
    >
      <img
        :key="slide.image"
        :src="'./assets/' + slide.image + '.webp'"
        fetchpriority="high"
        :alt="slide.title"
      />
      <span v-if="project"><Icon name="cube" />3D Scene <b>·</b> {{ project.duration / 1000 }}s</span>
    </a>
  </section>
</template>
