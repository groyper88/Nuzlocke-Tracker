<script lang="ts">
  let { t }: { t: string } = $props()
  const C: Record<string,string> = {Normal:'#7d7c66',Fire:'#c55a1c',Water:'#3f6fd0',Electric:'#a98600',Grass:'#478a31',Ice:'#38898a',Fighting:'#b02b25',Poison:'#8f3c8f',Ground:'#9a7a2c',Flying:'#6f5dc4',Psychic:'#cf3767',Bug:'#74800f',Rock:'#8a7728',Ghost:'#62507e',Dragon:'#5a2be0',Dark:'#5c493c',Steel:'#6b6b8a',Fairy:'#b8547a'}
</script>
<span class="type" style="--c:{C[t] ?? '#777'}">{t}</span>
