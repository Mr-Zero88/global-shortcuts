import GlobalShortcuts from './GlobalShortcuts';

// let session = sessionBus();
// let noteficationsProxy = await session.getProxyObject('org.freedesktop.Notifications', '/org/freedesktop/Notifications');
// let notifications = noteficationsProxy.getInterface('org.freedesktop.Notifications');
// notifications.Notify('appname', 0, '', 'title', 'body', [], {}, 5000);

(async () => {
    let globalShortcuts = await new GlobalShortcuts().ready;
    console.log(await globalShortcuts.version());
    // console.log(await globalShortcuts.list());
    console.log(await globalShortcuts.bindShortcuts())
    console.log('done');
})();