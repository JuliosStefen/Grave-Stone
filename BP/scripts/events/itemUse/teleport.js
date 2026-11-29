import { sendMessage } from '../../function/sendMessage';
import { world, system } from '@minecraft/server';

export let teleports = {}

export function teleportPlayer(player) {

    const playerName = player.name

    sendMessage('grave.teleport.startTeleport', { name: player.name });

    teleports[player.name] = {

        count: 10,
        location: player.location,
        slot: player.selectedSlotIndex
    }

    teleports[playerName].check = system.runInterval(() => {

        if (!world.getPlayers().find(p => p.name == playerName) || !teleports[playerName]) return stop(playerName);

        const { x, y, z } = teleports[playerName].location
        const { x: x2, y: y2, z: z2 } = player.location

        const mainHand = player.getComponent('equippable').getEquipment('Mainhand')

        player.spawnParticle('grave:teleport', { x, y: y + 1, z })

        if (

            mainHand?.typeId !== 'grave:map' ||
            teleports[playerName]?.slot !== player.selectedSlotIndex ||
            Math.abs(x - x2) >= 0.5 ||
            Math.abs(y - y2) >= 0.5 ||
            Math.abs(z - z2) >= 0.5

        ) {

            sendMessage('grave.teleport.abortedTeleport', { name: playerName });
            player.playSound('random.break');
            stop(playerName);
        }
    }, 5)

    teleports[playerName].teleport = system.runInterval(() => {

        if (!world.getPlayers().find(p => p.name == playerName) || !teleports[playerName]) return stop(playerName);

        const { x, y, z } = teleports[playerName].location
        const { x: x2, y: y2, z: z2 } = player.location

        const equippable = player.getComponent('equippable')
        const mainHand = equippable.getEquipment('Mainhand')
        const itemSave = JSON.parse(mainHand?.getDynamicProperty('mapSave') ?? '{}')

        if (

            mainHand?.typeId === 'grave:map' &&
            teleports[playerName]?.slot === player.selectedSlotIndex &&
            Math.abs(x - x2) <= 0.5 &&
            Math.abs(y - y2) <= 0.5 &&
            Math.abs(z - z2) <= 0.5

        ) {

            const { x, y, z } = itemSave.location
            const dimension = world.getDimension(itemSave.dimension)

            if (teleports[playerName].count == 4) {

                player.playSound('portal.trigger');
            }

            if (teleports[playerName].count <= 0) {

                equippable.setEquipment('Mainhand');

                sendMessage('grave.teleport.teleportTo', { name: playerName, withs: [x, y, z] });
                player.teleport({ x: (x + 0.5), y: (y + 0.5), z: (z + 0.5) }, { dimension });

                stop(playerName);

                system.runTimeout(() => {

                    player.playSound('mob.shulker.teleport');
                }, 5)

            } else {

                sendMessage('grave.teleport.teleportIn', { name: playerName, withs: [teleports[playerName].count] });
                teleports[playerName].count--
            }
        }

    }, 20)
}

function stop(name) {

    system.clearRun(teleports[name].check)
    system.clearRun(teleports[name].teleport)

    delete teleports[name]
}