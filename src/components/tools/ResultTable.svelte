<script lang="ts">
  import { renderCell, type ResultTable } from '../../lib/tools/regressionTables';
  import type { NumberLocale } from '../../lib/format/number';

  interface Props {
    table: ResultTable;
    decimals: number;
    locale: NumberLocale;
  }

  let { table, decimals, locale }: Props = $props();
</script>

<div class="table-scroll" role="region" aria-label={table.title} tabindex="0">
  <table>
    <caption>{table.title}</caption>
    <thead>
      <tr>
        {#each table.headers as h}
          <th scope="col">{h}</th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each table.rows as row}
        <tr>
          {#each row as cell, i}
            {#if i === 0 && typeof cell === 'string'}
              <th scope="row">{cell}</th>
            {:else}
              <td>{renderCell(cell, { decimals, locale })}</td>
            {/if}
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .table-scroll {
    overflow-x: auto;
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-md);
    background: var(--bg-white);
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.9rem;
    font-variant-numeric: tabular-nums;
  }
  caption {
    text-align: left;
    font-family: var(--font-heading);
    font-weight: 600;
    color: var(--text-dark);
    padding: 12px 14px 8px;
  }
  th,
  td {
    padding: 8px 14px;
    border-top: 1px solid var(--border-color);
    white-space: nowrap;
    text-align: right;
  }
  thead th {
    background: var(--bg-off-white);
    color: var(--text-grey);
    font-weight: 600;
    font-size: 0.8rem;
  }
  th[scope='row'],
  thead th:first-child {
    text-align: left;
    color: var(--text-dark);
    font-weight: 600;
  }
  .table-scroll:focus-visible {
    outline: 2px solid var(--primary-blue);
    outline-offset: 2px;
  }
</style>
