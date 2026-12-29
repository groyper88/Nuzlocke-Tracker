<script lang="ts">
  let { num, name }: { num: number; name: string } = $props()
</script>
{#if num > 0}<img class="sprite" loading="lazy" alt={name} src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/{num}.png" />{/if}
