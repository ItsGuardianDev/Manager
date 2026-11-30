@props(['name', 'shape' => 'round', 'size' => 'size-9'])
@php
    $words = preg_split('/\s+/', trim((string) $name), -1, PREG_SPLIT_NO_EMPTY);
    $initials = mb_strtoupper(mb_substr($words[0] ?? '?', 0, 1).(count($words) > 1 ? mb_substr(end($words), 0, 1) : ''));
    $hue = crc32(mb_strtolower((string) $name)) % 360;
@endphp
<span {{ $attributes->merge(['class' => "avatar grid {$size} shrink-0 place-items-center text-xs font-semibold ".($shape === 'square' ? 'rounded-xl' : 'rounded-full')]) }} style="--h: {{ $hue }}" aria-hidden="true">{{ $initials }}</span>
