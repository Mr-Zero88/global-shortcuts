import { ClientInterface, MessageBus, sessionBus, Variant } from "dbus-next";


export interface PropertiesInterface extends ClientInterface {
    Get: <T>(namespace: string, propertie: string) => Promise<{
        value: T,
        s: string
    }>;
    Set: <T>(namespace: string, propertie: string, value: T) => Promise<void>;
}

export interface RequestInterface extends ClientInterface {

}

export default class GlobalShortcuts {
    ready: Promise<this>;
    bus!: MessageBus & { name: string };
    globalShortcutsPortalInterface!: ClientInterface;
    propertiesInterface!: PropertiesInterface;
    session!: string;

    constructor() {
        this.ready = new Promise(async (resolve) => {
            this.bus = sessionBus() as any;
            let portalProxy = await this.bus.getProxyObject('org.freedesktop.portal.Desktop', '/org/freedesktop/portal/desktop');
            this.globalShortcutsPortalInterface = portalProxy.getInterface('org.freedesktop.portal.GlobalShortcuts');
            this.propertiesInterface = await portalProxy.getInterface<PropertiesInterface>('org.freedesktop.DBus.Properties');
            // console.log(await portalsProperties.Get('org.freedesktop.portal.GlobalShortcuts', 'version'));
            // console.log(this.portalsProxy.interfaces['org.freedesktop.portal.GlobalShortcuts']);
            this.session = await this.createSession();
            resolve(this);
        });
    }

    async version() {
        return (await this.propertiesInterface.Get<number>('org.freedesktop.portal.GlobalShortcuts', 'version')).value;
    }

    async createSession() {
        let [handleToken, handle] = this.getHandle("request");
        let [sessionHandleToken, sessionHandle] = this.getHandle("session");
        handle = (await this.globalShortcutsPortalInterface.CreateSession(
            {
                handle_token: new Variant('s', handleToken),
                session_handle_token: new Variant('s', sessionHandleToken)
            }
        ));
        let portalRequestProxy = await this.bus.getProxyObject('org.freedesktop.portal.Desktop', handle);
        let requestPortalInterface = await portalRequestProxy.getInterface<RequestInterface>('org.freedesktop.portal.Request');
        sessionHandle = await new Promise<string>((resolve) => requestPortalInterface.on('Response', (...[, changed]: any) => resolve(changed['session_handle'].value)));
        return sessionHandle;
    }

    async list() {
        let [handleToken, handle] = this.getHandle("request");
        let shortcuts = ""

        let response = this.globalShortcutsPortalInterface.ListShortcuts(this.session,
            {
                handle_token: new Variant('s', handleToken),
                shortcuts: new Variant('s', shortcuts)
            });


        let portalRequestProxy = await this.bus.getProxyObject('org.freedesktop.portal.Desktop', handle);
        let requestPortalInterface = await portalRequestProxy.getInterface<RequestInterface>('org.freedesktop.portal.Request');
        let list: any = new Promise<string>((resolve) => requestPortalInterface.on('Response', (...[, changed]: any) => resolve(changed)));

        handle = await response;

        if (list instanceof Promise)
            list = await list;
        return list;
    }

    async bindShortcuts() {
        let [handleToken, handle] = this.getHandle("request");

        handle = await this.globalShortcutsPortalInterface.BindShortcuts(this.session,
            [
                ["Test Hotkey", { "preferred_trigger": new Variant('s', 'Ctrl+M') }]
            ],
            "",
            {
                handle_token: new Variant('s', handleToken)
            }
        );

        let portalRequestProxy = await this.bus.getProxyObject('org.freedesktop.portal.Desktop', handle);
        let requestPortalInterface = await portalRequestProxy.getInterface<RequestInterface>('org.freedesktop.portal.Request');
        let response: any = await new Promise<string>((resolve) => requestPortalInterface.on('Response', (...[, changed]: any) => resolve(changed)));

        return response['shortcuts'].value;
    }

    getHandle(type: string) {
        let sender = this.bus.name.substring(1).replaceAll('.', '_');
        let token = `node_global_shortcuts_${type}_${Math.floor(Math.random() * 100000000)}`;
        return [token, `/org/freedesktop/portal/desktop/request/${sender}/${token}`];
    }
}
