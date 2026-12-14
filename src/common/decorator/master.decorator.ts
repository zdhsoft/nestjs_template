import { getLogger, utils, XCommonRet } from 'xmcommon';

const log = getLogger(__filename);

const SINGLETON_KEY = Symbol('master');

/**
 * master 装饰器返回的装饰器函数类型
 * - 不约束 T 的构造签名：any[] 在构造参数位置是逆变，unknown[]/never[] 都会拒绝
 *   带参或私有构造的类，因此这里保留宽松约束，与原始实现行为一致
 */
type TMasterDecorator = <T>(paramBase: T) => T;

/** 可实例化的构造签名 */
type TInstantiable = new (...paramArgs: never[]) => object;

/** master 实例只需要（可选地）提供 init 方法 */
export interface IMasterInstance {
    init?: (...paramArgs: unknown[]) => unknown;
}

/** master列表元素类型 */
interface IMasterListType {
    /** master实例 */
    p: IMasterInstance;
    /** master的名称 */
    name: string;
    /** 调用初始化的参数列表 */
    param: unknown[];
}
const masterList: IMasterListType[] = [];
const masterListAfter: IMasterListType[] = [];

type TSignleton = {
    [SINGLETON_KEY]?: object;
};

/**
 * 创建一个单例代理
 * @param paramBase 被装饰的类
 * @param paramTargetList 需要注册的列表
 * @param paramName master 名称
 * @param paramArgs 初始化参数
 */
function createSingletonProxy(
    paramBase: object,
    paramTargetList: IMasterListType[],
    paramName: string,
    paramArgs: unknown[],
): object {
    const proxy = new Proxy(paramBase, {
        construct(paramTarget: TSignleton, paramArgList, paramNewTarget) {
            if ((paramTarget as { prototype?: object }).prototype !== paramNewTarget.prototype) {
                return Reflect.construct(paramTarget as TInstantiable, paramArgList, paramNewTarget);
            }
            if (!paramTarget[SINGLETON_KEY]) {
                paramTarget[SINGLETON_KEY] = Reflect.construct(
                    paramTarget as TInstantiable,
                    paramArgList,
                    paramNewTarget,
                );
            }
            return paramTarget[SINGLETON_KEY];
        },
    });
    const instance = new (proxy as unknown as TInstantiable)();
    paramTargetList.push({ p: instance as IMasterInstance, name: paramName, param: paramArgs });
    return proxy;
}

/**
 * master 装饰器
 * @param paramName master的名称
 * @paramArgs paramArgs 调用master初始化时的参数列表
 * @returns
 */
export function Master(paramName: string, ...paramArgs: unknown[]): TMasterDecorator {
    const p: TMasterDecorator = <T>(paramBase: T): T => {
        return createSingletonProxy(paramBase as object, masterList, paramName, paramArgs) as T;
    };
    return p;
}
/**
 * master 装饰器
 * @param paramName master的名称
 * @paramArgs paramArgs 调用master初始化时的参数列表
 * @returns
 */
export function MasterAfter(paramName: string, ...paramArgs: unknown[]): TMasterDecorator {
    const p: TMasterDecorator = <T>(paramBase: T): T => {
        return createSingletonProxy(paramBase as object, masterListAfter, paramName, paramArgs) as T;
    };
    return p;
}
/**
 * 执行模块初始化
 * - 这个是在指定的环境加载配置完成后执行
 */
export function initMaster() {
    log.info(`全局master初始化开始: 共个${masterList.length}模块`);
    for (let i = 0; i < masterList.length; i++) {
        const f = masterList[i];
        log.info(`>>>>处理[${i + 1}]:"${f.name}"`);
        if (utils.isFunction(f?.p?.init)) {
            log.info('>>>>>>>>初始化master模块:"' + f.name + '"');
            const param = [];
            if (utils.isArray(f.param)) {
                param.push(...f.param);
            }
            const r = f.p.init(...param) as XCommonRet;
            if (r instanceof XCommonRet) {
                if (r.isNotOK) {
                    //
                    log.error(`>>>>>>>>>>>>初始化master模块"${f.name}"失败: code:${r.err}, msg:${r.msg}`);
                    return r;
                }
            } else if (utils.isNotNull(r)) {
                log.info(`>>>>>>>>>>>>初始化master模块"${f.name}"结果：${JSON.stringify(r)}`);
            }
        }
    }
    log.info('全局master初始化完成');
    return new XCommonRet();
}

/**
 * 执行模块初始化
 * - 这个在app实始化后，开始执行
 */
export function initMasterAfter() {
    log.info(`全局master After初始化开始: 共个${masterListAfter.length}模块`);
    for (let i = 0; i < masterListAfter.length; i++) {
        const f = masterListAfter[i];
        log.info(`>>>>处理[${i + 1}]:"${f.name}"`);
        if (utils.isFunction(f?.p?.init)) {
            log.info('>>>>>>>>初始化master模块:"' + f.name + '"');
            const param = [];
            if (utils.isArray(f.param)) {
                param.push(...f.param);
            }
            const r = f.p.init(...param) as XCommonRet;
            if (r instanceof XCommonRet) {
                if (r.isNotOK) {
                    //
                    log.error(`>>>>>>>>>>>>初始化master模块"${f.name}"失败: code:${r.err}, msg:${r.msg}`);
                    return r;
                }
            } else if (utils.isNotNull(r)) {
                log.info(`>>>>>>>>>>>>初始化master模块"${f.name}"结果：${JSON.stringify(r)}`);
            }
        }
    }
    log.info('全局master after初始化完成');
    return new XCommonRet();
}
