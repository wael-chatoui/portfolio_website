import Image from 'next/image';
import { getTranslations } from 'next-intl/server';

export default async function Outil() {
  const t = await getTranslations('projet-phoenix');
  return (
    <section id="outil" className="pj-piste ph-s3" data-scene data-theme="sombre" aria-labelledby="ph-h3" aria-describedby="ph-desc3">
      <p className="sr-only" id="ph-desc3">{t('outil.s3')}</p>
      <div className="pj-calque">
        <p className="ph-num ph-num3 t-chiffre" aria-hidden="true">03</p>
        <div className="ph-s3-tete">
          <h2 className="ph-h3" id="ph-h3">
            <span className="etiquette ph-k">{t('outil.k')}</span>
          </h2>
          <p className="ph-ill3 etiquette">
            <i className="ph-led" aria-hidden="true" />
            {t('outil.ill3')}
          </p>
        </div>
        <div className="ph-fenetres" id="ph-fenetres" aria-hidden="true">
          <div className="ph-nav" id="ph-nav" data-lang="es" data-vue="ok" data-sel="1" data-occ="0" data-pop="0">
            <div className="ph-barrefen" aria-hidden="true">
              <i />
              <i />
              <i />
              <span>{t('outil.barrefen')}</span>
            </div>
            <div className="ph-nav-corps">
              <Image src="/parcours/projects/phoenix/hero-accueil.jpg" className="ph-nav-cap" width={960} height={600} alt="" loading="eager" decoding="async" sizes="(max-width: 700px) 90vw, 960px" />
              <div className="ph-ui">
                <div className="ph-u-tete">
                  <span className="ph-u-logo">
                    <i />
                    {t('outil.u-logo')}{' '}
                    <b>{t('outil.u-logo_2')}</b>
                  </span>
                  <span className="ph-u-lang">
                    <b className="ph-u-lg">
                      <span className="ph-t">
                        <span lang="fr">{t('outil.u-lg_fr')}</span>
                        <span lang="en">{t('outil.u-lg_en')}</span>
                        <span lang="es">{t('outil.u-lg_es')}</span>
                      </span>
                    </b>
                    <svg viewBox="0 0 10 6" aria-hidden="true" focusable="false">
                      <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                    <span className="ph-u-pop">
                      <b data-l="fr">{t('outil.u-pop')}</b>
                      <b data-l="en">{t('outil.u-pop_2')}</b>
                      <b data-l="es">{t('outil.u-pop_3')}</b>
                    </span>
                  </span>
                  <span className="ph-u-cta">
                    <span className="ph-t">
                      <span lang="fr">{t('outil.u-cta_fr')}</span>
                      <span lang="en">{t('outil.u-cta_en')}</span>
                      <span lang="es">{t('outil.u-cta_es')}</span>
                    </span>
                  </span>
                </div>
                <div className="ph-u-hero">
                  <p className="ph-u-h">
                    <span className="ph-t">
                      <span lang="fr">{t('outil.u-h_fr')}</span>
                      <span lang="en">{t('outil.u-h_en')}</span>
                      <span lang="es">{t('outil.u-h_es')}</span>
                    </span>
                  </p>
                </div>
                <ol className="ph-u-etapes">
                  <li className="e1">
                    <b>1</b>
                    <span className="ph-t">
                      <span lang="fr">{t('outil.e1_fr')}</span>
                      <span lang="en">{t('outil.e1_en')}</span>
                      <span lang="es">{t('outil.e1_es')}</span>
                    </span>
                  </li>
                  <li className="e2">
                    <b>2</b>
                    <span className="ph-t">
                      <span lang="fr">{t('outil.e2_fr')}</span>
                      <span lang="en">{t('outil.e2_en')}</span>
                      <span lang="es">{t('outil.e2_es')}</span>
                    </span>
                  </li>
                  <li className="e3">
                    <b>3</b>
                    <span className="ph-t">
                      <span lang="fr">{t('outil.e3_fr')}</span>
                      <span lang="en">{t('outil.e3_en')}</span>
                      <span lang="es">{t('outil.e3_es')}</span>
                    </span>
                  </li>
                  <li className="e4">
                    <b>4</b>
                    <span className="ph-t">
                      <span lang="fr">{t('outil.e4_fr')}</span>
                      <span lang="en">{t('outil.e4_en')}</span>
                      <span lang="es">{t('outil.e4_es')}</span>
                    </span>
                  </li>
                </ol>
                <div className="ph-u-corps">
                  <div className="ph-u-v ph-u-v1">
                    <div className="ph-u-g">
                      <div className="ph-u-col">
                        <p className="ph-u-t">
                          <span className="ph-t">
                            <span lang="fr">{t('outil.u-t_fr')}</span>
                            <span lang="en">{t('outil.u-t_en')}</span>
                            <span lang="es">{t('outil.u-t_es')}</span>
                          </span>
                        </p>
                        <ul className="ph-u-cartes">
                          <li className="ph-u-carte" data-i="0">
                            <span className="ph-u-cl1">
                              <span className="ph-u-cn">
                                <span className="ph-t">
                                  <span lang="fr">{t('outil.u-cn_fr')}</span>
                                  <span lang="en">{t('outil.u-cn_en')}</span>
                                  <span lang="es">{t('outil.u-cn_es')}</span>
                                </span>
                              </span>
                              <span className="ph-u-jours">
                                <span className="ph-t">
                                  <span lang="fr">{t('outil.u-jours_fr')}</span>
                                  <span lang="en">{t('outil.u-jours_en')}</span>
                                  <span lang="es">{t('outil.u-jours_es')}</span>
                                </span>
                              </span>
                            </span>
                            <i className="ph-u-coche">
                              <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                                <path d="M2.4 6.4l2.3 2.3 4.9-5.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                              </svg>
                            </i>
                          </li>
                          <li className="ph-u-carte" data-i="1">
                            <span className="ph-u-cl1">
                              <span className="ph-u-cn">
                                <span className="ph-t">
                                  <span lang="fr">{t('outil.u-cn_fr_2')}</span>
                                  <span lang="en">{t('outil.u-cn_en_2')}</span>
                                  <span lang="es">{t('outil.u-cn_es_2')}</span>
                                </span>
                              </span>
                              <span className="ph-u-jours">
                                <span className="ph-t">
                                  <span lang="fr">{t('outil.u-jours_fr_2')}</span>
                                  <span lang="en">{t('outil.u-jours_en_2')}</span>
                                  <span lang="es">{t('outil.u-jours_es_2')}</span>
                                </span>
                              </span>
                            </span>
                            <i className="ph-u-coche">
                              <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                                <path d="M2.4 6.4l2.3 2.3 4.9-5.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                              </svg>
                            </i>
                          </li>
                          <li className="ph-u-carte" data-i="2">
                            <span className="ph-u-cl1">
                              <span className="ph-u-cn">
                                <span className="ph-t">
                                  <span lang="fr">{t('outil.u-cn_fr_3')}</span>
                                  <span lang="en">{t('outil.u-cn_en_3')}</span>
                                  <span lang="es">{t('outil.u-cn_es_3')}</span>
                                </span>
                              </span>
                              <span className="ph-u-jours">
                                <span className="ph-t">
                                  <span lang="fr">{t('outil.u-jours_fr_3')}</span>
                                  <span lang="en">{t('outil.u-jours_en_3')}</span>
                                  <span lang="es">{t('outil.u-jours_es_3')}</span>
                                </span>
                              </span>
                            </span>
                            <i className="ph-u-coche">
                              <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                                <path d="M2.4 6.4l2.3 2.3 4.9-5.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                              </svg>
                            </i>
                          </li>
                          <li className="ph-u-carte" data-i="3">
                            <span className="ph-u-cl1">
                              <span className="ph-u-cn">
                                <span className="ph-t">
                                  <span lang="fr">{t('outil.u-cn_fr_4')}</span>
                                  <span lang="en">{t('outil.u-cn_en_4')}</span>
                                  <span lang="es">{t('outil.u-cn_es_4')}</span>
                                </span>
                              </span>
                              <span className="ph-u-jours">
                                <span className="ph-t">
                                  <span lang="fr">{t('outil.u-jours_fr_4')}</span>
                                  <span lang="en">{t('outil.u-jours_en_4')}</span>
                                  <span lang="es">{t('outil.u-jours_es_4')}</span>
                                </span>
                              </span>
                            </span>
                            <i className="ph-u-coche">
                              <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                                <path d="M2.4 6.4l2.3 2.3 4.9-5.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                              </svg>
                            </i>
                          </li>
                        </ul>
                      </div>
                      <div className="ph-u-col ph-u-dates">
                        <p className="ph-u-t">
                          <span className="ph-t">
                            <span lang="fr">{t('outil.u-t_fr_2')}</span>
                            <span lang="en">{t('outil.u-t_en_2')}</span>
                            <span lang="es">{t('outil.u-t_es_2')}</span>
                          </span>
                        </p>
                        <ul className="ph-u-radios">
                          <li className="on">
                            <i />
                            <span className="ph-t">
                              <span lang="fr">{t('outil.on_fr')}</span>
                              <span lang="en">{t('outil.on_en')}</span>
                              <span lang="es">{t('outil.on_es')}</span>
                            </span>
                          </li>
                          <li>
                            <i />
                            <span className="ph-t">
                              <span lang="fr">{t('outil.u-radios_fr')}</span>
                              <span lang="en">{t('outil.u-radios_en')}</span>
                              <span lang="es">{t('outil.u-radios_es')}</span>
                            </span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                  <div className="ph-u-v ph-u-v2">
                    <p className="ph-u-t">
                      <span className="ph-t">
                        <span lang="fr">{t('outil.u-t_fr_3')}</span>
                        <span lang="en">{t('outil.u-t_en_3')}</span>
                        <span lang="es">{t('outil.u-t_es_3')}</span>
                      </span>
                    </p>
                    <ul className="ph-u-occs">
                      <li className="ph-u-occ" data-i="0">
                        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                          <path d="M2 17V7m0 6h20v4M22 13v-2a3 3 0 0 0-3-3H10v5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                          <circle cx="5.5" cy="10" r="1.6" fill="currentColor" />
                        </svg>
                        <span className="ph-u-cn">
                          <span className="ph-t">
                            <span lang="fr">{t('outil.u-cn_fr_5')}</span>
                            <span lang="en">{t('outil.u-cn_en_5')}</span>
                            <span lang="es">{t('outil.u-cn_es_5')}</span>
                          </span>
                        </span>
                        <i className="ph-u-coche">
                          <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                            <path d="M2.4 6.4l2.3 2.3 4.9-5.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                          </svg>
                        </i>
                      </li>
                      <li className="ph-u-occ" data-i="1">
                        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                          <path d="M2 17V7m0 6h20v4M22 13v-2a3 3 0 0 0-3-3H6v5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span className="ph-u-cn">
                          <span className="ph-t">
                            <span lang="fr">{t('outil.u-cn_fr_6')}</span>
                            <span lang="en">{t('outil.u-cn_en_6')}</span>
                            <span lang="es">{t('outil.u-cn_es_6')}</span>
                          </span>
                        </span>
                        <i className="ph-u-coche">
                          <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                            <path d="M2.4 6.4l2.3 2.3 4.9-5.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                          </svg>
                        </i>
                      </li>
                      <li className="ph-u-occ" data-i="2">
                        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                          <path d="M2 17V7m0 6h20v4M22 13v-2a3 3 0 0 0-3-3H6v5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                          <circle cx="8" cy="10" r="1.5" fill="currentColor" />
                          <circle cx="14" cy="10" r="1.5" fill="currentColor" />
                        </svg>
                        <span className="ph-u-cn">
                          <span className="ph-t">
                            <span lang="fr">{t('outil.u-cn_fr_7')}</span>
                            <span lang="en">{t('outil.u-cn_en_7')}</span>
                            <span lang="es">{t('outil.u-cn_es_7')}</span>
                          </span>
                        </span>
                        <i className="ph-u-coche">
                          <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                            <path d="M2.4 6.4l2.3 2.3 4.9-5.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                          </svg>
                        </i>
                      </li>
                    </ul>
                  </div>
                  <div className="ph-u-v ph-u-v4">
                    <p className="ph-u-t">
                      <span className="ph-t">
                        <span lang="fr">{t('outil.u-t_fr_4')}</span>
                        <span lang="en">{t('outil.u-t_en_4')}</span>
                        <span lang="es">{t('outil.u-t_es_4')}</span>
                      </span>
                    </p>
                    <dl className="ph-u-liste">
                      <div>
                        <dt>
                          <span className="ph-t">
                            <span lang="fr">{t('outil.u-liste_fr')}</span>
                            <span lang="en">{t('outil.u-liste_en')}</span>
                            <span lang="es">{t('outil.u-liste_es')}</span>
                          </span>
                        </dt>
                        <dd>
                          <span className="ph-t">
                            <span lang="fr">{t('outil.u-liste_fr_2')}</span>
                            <span lang="en">{t('outil.u-liste_en_2')}</span>
                            <span lang="es">{t('outil.u-liste_es_2')}</span>
                          </span>
                          {' '}·{' '}
                          <span className="ph-t">
                            <span lang="fr">{t('outil.u-liste_fr_3')}</span>
                            <span lang="en">{t('outil.u-liste_en_3')}</span>
                            <span lang="es">{t('outil.u-liste_es_3')}</span>
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt>
                          <span className="ph-t">
                            <span lang="fr">{t('outil.u-liste_fr_4')}</span>
                            <span lang="en">{t('outil.u-liste_en_4')}</span>
                            <span lang="es">{t('outil.u-liste_es_4')}</span>
                          </span>
                        </dt>
                        <dd>
                          <span className="ph-t">
                            <span lang="fr">{t('outil.u-liste_fr_5')}</span>
                            <span lang="en">{t('outil.u-liste_en_5')}</span>
                            <span lang="es">{t('outil.u-liste_es_5')}</span>
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt>
                          <span className="ph-t">
                            <span lang="fr">{t('outil.u-liste_fr_6')}</span>
                            <span lang="en">{t('outil.u-liste_en_6')}</span>
                            <span lang="es">{t('outil.u-liste_es_6')}</span>
                          </span>
                        </dt>
                        <dd className="ph-u-nom">{t('outil.u-nom')}</dd>
                      </div>
                    </dl>
                    <p className="ph-u-bouton">
                      <span className="ph-t">
                        <span lang="fr">{t('outil.u-bouton_fr')}</span>
                        <span lang="en">{t('outil.u-bouton_en')}</span>
                        <span lang="es">{t('outil.u-bouton_es')}</span>
                      </span>
                    </p>
                    <p className="ph-u-sans">
                      <span className="ph-t">
                        <span lang="fr">{t('outil.u-sans_fr')}</span>
                        <span lang="en">{t('outil.u-sans_en')}</span>
                        <span lang="es">{t('outil.u-sans_es')}</span>
                      </span>
                    </p>
                  </div>
                  <div className="ph-u-v ph-u-vok">
                    <span className="ph-u-rond">
                      <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                        <path d="M2.4 6.4l2.3 2.3 4.9-5.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                      </svg>
                    </span>
                    <p className="ph-u-t ph-u-ok">
                      <span className="ph-t">
                        <span lang="fr">{t('outil.u-t_fr_5')}</span>
                        <span lang="en">{t('outil.u-t_en_5')}</span>
                        <span lang="es">{t('outil.u-t_es_5')}</span>
                      </span>
                    </p>
                    <p className="ph-u-codep">{t('outil.u-codep')}</p>
                  </div>
                </div>
              </div>
              <i className="ph-curseur" id="ph-curseur">
                <i className="ph-onde" />
                <svg viewBox="0 0 24 28" aria-hidden="true" focusable="false">
                  <path d="M3 2l17 12-7.4 1.6L16.8 24l-3.6 1.6-4.2-8.2L3 22z" fill="#fff" stroke="#1d1d1b" strokeWidth="1.6" strokeLinejoin="round" />
                </svg>
              </i>
            </div>
          </div>
          <div className="ph-dash" id="ph-dash" data-etat="1">
            <div className="ph-barrefen" aria-hidden="true">
              <i />
              <i />
              <i />
              <span>{t('outil.barrefen_2')}</span>
            </div>
            <div className="ph-d-corps">
              <div className="ph-d-tete">
                <div>
                  <p className="ph-d-h">{t('outil.d-h')}</p>
                </div>
              </div>
              <div className="ph-d-tab" role="presentation">
                <div className="ph-d-l ph-d-th">
                  <span>{t('outil.d-l')}</span>
                  <span>{t('outil.d-l_2')}</span>
                  <span>{t('outil.d-l_3')}</span>
                  <span>{t('outil.d-l_4')}</span>
                </div>
                <div className="ph-d-l ph-d-new" id="ph-d-new">
                  <span className="ph-d-c">{t('outil.d-c')}</span>
                  <span>{t('outil.d-l_5')}</span>
                  <span>{t('outil.d-l_6')}</span>
                  <span>
                    <b className="ph-d-s ph-d-att">{t('outil.d-s')}</b>
                  </span>
                </div>
                <div className="ph-d-l">
                  <span className="ph-d-c">{t('outil.d-c_2')}</span>
                  <span>{t('outil.d-l_7')}</span>
                  <span>{t('outil.d-l_8')}</span>
                  <span>
                    <b className="ph-d-s ph-d-conf">{t('outil.d-s_2')}</b>
                  </span>
                </div>
                <div className="ph-d-l">
                  <span className="ph-d-c">{t('outil.d-c_4')}</span>
                  <span>{t('outil.d-l_11')}</span>
                  <span>{t('outil.d-l_12')}</span>
                  <span>
                    <b className="ph-d-s ph-d-att">{t('outil.d-s_4')}</b>
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="ph-envoi" id="ph-envoi">
            <i />
            <i />
            <i />
            <b>{t('outil.envoi')}</b>
          </div>
        </div>
        <div className="ph-legs" id="ph-legs">
          <ol className="ph-legs-l">
            <li className="ph-leg" data-i="0">
              <p className="etiquette ph-leg-k">{t('outil.leg-k')}</p>
              <h3 className="ph-leg-t">{t('outil.leg-t')}</h3>
            </li>
            <li className="ph-leg" data-i="1">
              <p className="etiquette ph-leg-k">{t('outil.leg-k_2')}</p>
              <h3 className="ph-leg-t">{t('outil.leg-t_2')}</h3>
            </li>
            <li className="ph-leg" data-i="2">
              <p className="etiquette ph-leg-k">{t('outil.leg-k_3')}</p>
              <h3 className="ph-leg-t">{t('outil.leg-t_3')}</h3>
            </li>
            <li className="ph-leg" data-i="3">
              <p className="etiquette ph-leg-k">{t('outil.leg-k_4')}</p>
              <h3 className="ph-leg-t">{t('outil.leg-t_4')}</h3>
            </li>
            <li className="ph-leg" data-i="4">
              <p className="etiquette ph-leg-k">{t('outil.leg-k_5')}</p>
              <h3 className="ph-leg-t">{t('outil.leg-t_5')}</h3>
            </li>
            <li className="ph-leg" data-i="5">
              <p className="etiquette ph-leg-k">{t('outil.leg-k_6')}</p>
              <h3 className="ph-leg-t">{t('outil.leg-t_6')}</h3>
            </li>
          </ol>
        </div>
        <div className="ph-regle" id="ph-regle" aria-hidden="true">
          <i className="ph-regle-c" id="ph-regle-c" />
          <span className="ph-regle-n" />
          <span className="ph-regle-n" />
          <span className="ph-regle-n" />
          <span className="ph-regle-n" />
          <span className="ph-regle-n" />
          <span className="ph-regle-n" />
          <span className="ph-regle-n" />
        </div>
      </div>
    </section>
  );
}
