<script lang="ts">
  interface Props {
    /** String SVG mandiri dari buildScatterSvg (semua teks sudah di-escape). */
    svg: string;
  }

  let { svg }: Props = $props();
</script>

<div class="chart">
  {@html svg}
</div>

<style>
  .chart {
    background: var(--bg-white);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-md);
    padding: 8px;
  }
  .chart :global(svg) {
    display: block;
    width: 100%;
    height: auto;
  }
</style>
